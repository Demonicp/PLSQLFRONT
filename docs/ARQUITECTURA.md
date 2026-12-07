# MediCitas · Arquitectura del frontend

Aplicación web del proyecto de citas médicas. Consume el backend PL/SQL de Oracle (paquetes
`PKG_SEGURIDAD`, `PKG_CITAS`, `PKG_HISTORIA` y `PKG_FARMACIA`) y también funciona sin base de datos
con datos simulados.

---

## 1. Stack

| Pieza | Tecnología |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack) |
| UI | React 19 + Tailwind CSS 4 |
| Componentes | shadcn estilo `base-nova` sobre **Base UI** (`@base-ui/react`) |
| Datos | `oracledb` (modo thin) + repositorio mock |
| Validación | `zod` |
| Sesión | Cookie firmada con HMAC (`node:crypto`) |
| Gráficas | Recharts |

---

## 2. Visión general

```
┌──────────────────────────── Navegador ────────────────────────────┐
│  Componentes React (cliente)                                      │
│  - Formularios, selects, tablas                                   │
└───────────────▲──────────────────────────────┬────────────────────┘
                │ respuestas / RSC             │ submit de formulario
                │                              ▼
┌───────────────┴──────────────── Server Action (Next.js) ──────────┐
│  src/app/actions/*.ts                                             │
│  - requireRol()  (sesión + rol)                                   │
│  - zod           (validación)                                     │
│  - getRepository().metodo(...)                                    │
└───────────────▲──────────────────────────────┬────────────────────┘
                │                              │
                │                              ▼
┌───────────────┴──────────────── Capa de datos ────────────────────┐
│  src/lib/data/index.ts → getRepository()                          │
│  ├─ mock   (en memoria)                                           │
│  └─ oracle (SELECTs + BEGIN PKG_...; END;)                        │
└───────────────▲──────────────────────────────┬────────────────────┘
                │                              │ oracledb
                │                              ▼
┌───────────────┴──────────────── Oracle XE ────────────────────────┐
│  PKG_SEGURIDAD / PKG_CITAS / triggers / tablas                    │
└───────────────────────────────────────────────────────────────────┘
```

**Idea clave:** no hay un controlador REST por cada operación. Next.js usa **Server Actions**:
funciones que se ejecutan en el servidor y que el cliente invoca desde un formulario o un botón. Esas
funciones son el equivalente a un `@PostMapping` de Spring Boot; la lógica de negocio vive en el
repositorio y, en modo Oracle, termina en un procedimiento PL/SQL.

La única ruta HTTP “clásica” es `src/app/api/health/route.ts` (diagnóstico de la conexión).

---

## 3. Estructura

```
src/
  proxy.ts                    # gate de sesión y permisos (Next 16: Proxy = middleware)
  app/
    (app)/                    # rutas protegidas + AppShell
      layout.tsx              # requireSesion() + AppShell
      page.tsx                # dashboard
      citas/ agendas/ consultas/ historias/ recetas/ farmacia/ ...
      sin-acceso/page.tsx
    (auth)/login/page.tsx     # login
    actions/                  # Server Actions
      auth.ts                 # login / logout
      citas.ts                # crear / cancelar / cancelación masiva
      consultas.ts            # registrar consulta
      recetas.ts              # emitir / dispensar receta
      preview.ts              # reiniciar demo
    api/health/route.ts       # diagnóstico Oracle
  components/
    layout/                   # sidebar, topbar, nav
    citas/ agendas/ ...       # vistas por módulo
    ui/                       # shadcn (Base UI)
  lib/
    auth/                     # token, session, access, dal
    data/                     # index + mock + oracle
    db/oracle.ts              # pool oracledb
    domain/                   # types, estados, agenda, roles
    format.ts                 # fechas America/Bogota
```

---

## 4. Sesión y protección de rutas

1. **Login** (`src/components/login/login-form.tsx`) envía usuario y contraseña a
   `loginAction` (`src/app/actions/auth.ts`).
2. `loginAction` llama `getRepository().login(...)`:
   - Oracle: `BEGIN PKG_SEGURIDAD.PRO_INICIAR_SESION(...); END;` con `BIND_OUT`.
   - Mock: usuarios demo definidos en `mock/repository.ts`.
3. Con la respuesta se crea la cookie **`medicitas_session`** firmada con HMAC
   (`src/lib/auth/token.ts`, `session.ts`). Guarda `idUsuario`, `usuario`, `rol`, `idEntidad` y `nombre`.
4. `src/proxy.ts` (Next 16) lee la cookie:
   - sin sesión → `redirect('/login?next=...')`;
   - rol sin permiso → `redirect('/sin-acceso')`;
   - ya logueado en `/login` → `redirect('/')`.
5. `src/lib/auth/access.ts` tiene la matriz `ROL → rutas`.
6. Cada Server Action vuelve a validar con `requireRol(...)` (`src/lib/auth/dal.ts`) — el proxy es solo
   una comprobación optimista.

| Rol | Home | Acceso principal |
| --- | --- | --- |
| `ADMIN` | `/` | todo |
| `RECEPCION` | `/citas` | agendas, citas, pacientes, médicos |
| `MEDICO` | `/citas` | sus agendas, citas, consultas, historias, recetas (emite y anula las suyas) y pacientes |
| `PACIENTE` | `/citas` | sus citas, historias y recetas (solo consulta) |
| `FARMACEUTICO` | `/farmacia` | farmacia y recetas (dispensa parcial/completa) |
| `AUDITOR` | `/auditoria` | reportes, auditoría y seguridad (lectura) |

> La cancelación masiva (`/citas/cancelacion-masiva`) es exclusiva de `ADMIN`; el paquete
> `PKG_CITAS.PRO_CANCELAR_CITAS_MEDICO` también valida el actor contra `TBL_USUARIOS`.

**Alcance de datos por identidad:** `PACIENTE`, `MEDICO` y `FARMACEUTICO` usan `sesion.idEntidad`
para filtrar las lecturas (citas, historias, recetas, agendas, pacientes, dashboard). Las acciones
también validan propiedad: un paciente solo agenda/cancela para sí y consulta sus recetas; un médico
solo opera sobre su agenda, sus consultas y sus recetas (incluida la anulación); el farmacéutico
dispensa parcial o completamente; recepción/admin pueden operar sobre cualquiera. No se confía en los
IDs que envía el formulario.

---

## 5. Cómo se “manda” al backend (ejemplo: crear cita)

### 5.1 El formulario

`src/components/citas/nueva-cita-form.tsx` (cliente) llama a la Server Action:

```tsx
const result = await crearCitaAction({
  pacienteId: Number(pacienteId),
  medicoId: Number(medicoId),
  agendaId: Number(agendaId),
  inicio: horaInicio,          // ISO con -05:00
  motivo: motivo.trim() || undefined,
});
```

### 5.2 La Server Action

`src/app/actions/citas.ts`:

```ts
export async function crearCitaAction(input: NuevaCitaInput): Promise<ActionResult> {
  const sesion = await requireRol(["ADMIN", "MEDICO", "RECEPCION", "PACIENTE"]);
  const parsed = nuevaCitaSchema.safeParse(input);   // zod
  if (!parsed.success) return { ok: false, message: "Revisa los datos de la cita." };

  const data = { ...parsed.data };
  if (sesion.rol === "PACIENTE") data.pacienteId = sesion.idEntidad; // solo para sí
  if (sesion.rol === "MEDICO") {
    // valida que la agenda sea suya y fuerza data.medicoId = sesion.idEntidad
  }

  const cita = await getRepository().crearCita(data);
  refreshCitas();                                  // revalidatePath
  return { ok: true, message: "Cita agendada correctamente.", id: cita.id };
}
```

> Por eso el formulario oculta el selector de paciente a un `PACIENTE` y el de médico a un `MEDICO`:
> la Server Action vuelve a imponer la identidad. Recepción/Admin eligen ambos.

### 5.3 El repositorio

`src/lib/data/index.ts` elige mock u oracle según `DATA_SOURCE`:

```ts
export function getRepository(): AppRepository {
  return getDataSource() === "oracle" ? oracleRepository : mockRepository;
}
```

En Oracle (`src/lib/data/oracle/repository.ts`):

```ts
const result = await withOracleConnection((connection) =>
  connection.execute(
    `BEGIN PKG_CITAS.PRO_RESERVAR_CITA(:paciente, :agenda, :inicio, :motivo, :actor, :id); END;`,
    {
      paciente: input.pacienteId,
      agenda: input.agendaId,
      inicio: oracleLocalDate(input.inicio), // 'YYYY-MM-DD HH24:MI:SS' Bogotá
      motivo: input.motivo ?? null,
      actor: "web",
      id: { dir: BIND_OUT, type: NUMBER },   // devuelve ID_CITA
    }
  )
);
const cita = await fetchCita(Number(result.outBinds.id));
```

### 5.4 El procedimiento

`PKG_CITAS.PRO_RESERVAR_CITA` (ver `PLSQLBACK/README.md`):
bloquea los bloques del médico en la fecha, valida hora/alineación/solape, inserta la cita, recalcula
el bloque y hace `COMMIT`. Los triggers de secuencia y auditoría se disparan solos.

### 5.5 La respuesta

- Éxito → `{ ok: true, id }` → toast + `router.push('/citas')`.
- Error `ORA-20010/20015/20016...` → el repositorio lo traduce
  (“Ese horario acaba de ser ocupado…”) → `{ ok: false, message }` → toast de error.

### Resumen del “contrato”

| Campo del formulario | `NuevaCitaInput` | Bind PL/SQL | Columna |
| --- | --- | --- | --- |
| Paciente | `pacienteId` | `:paciente` | `TBL_CITAS.ID_PACIENTE` |
| Médico | `medicoId` | — (se valida por agenda) | — |
| Bloque | `agendaId` | `:agenda` | `TBL_CITAS.ID_AGENDA` |
| Hora inicio | `inicio` (ISO) | `:inicio` (`YYYY-MM-DD HH24:MI:SS`) | `FECHA_HORA_INICIO` |
| Motivo | `motivo` | `:motivo` | `MOTIVO` |
| — | — | `:id` OUT | `ID_CITA` |

> La duración de la cita (**90 min**) está en dos constantes que deben coincidir:
> `PKG_CITAS.C_DURACION_MINUTOS` (Oracle) y `DURACION_CITA_MINUTOS` (`src/lib/domain/agenda.ts`).

---

## 6. Disponibilidad y agenda

- `getAgendas()` (Oracle) trae los **bloques** (`TBL_AGENDAS_MEDICOS`) y las citas activas del rango.
- `src/lib/domain/agenda.ts` calcula los cupos:

```ts
cuposDelBloque(inicio, fin, citas) // inicios alineados a 90 min sin cruce
```

- Cada `Agenda` que viaja al cliente incluye: `inicio`, `fin`, `cupos[]` (ISO), `cuposLibres`,
  `cuposTotales`, `citas[]` y `duracionMinutos`.
- `/agendas` muestra el **bloque de atención** (07:00–12:00) y los chips **07:00–08:30**,
  **08:30–10:00**, **10:00–11:30**.
- `/citas/nueva` permite elegir bloque + hora; desde `/agendas` se llega con
  `?agendaId=...&inicio=...`.

---

## 7. Catálogo de parámetros (ojo)

`TBL_PARAMETROS.NOMBRE` es el **tipo** (`ESPECIALIDAD`, `GENERO`, `TIPO_SANGRE`…) y `VALOR` es el dato
(`Cardiología`, `Masculino`, `O+`). Las consultas del repositorio Oracle deben usar `VALOR` para
mostrar texto. Usar `NOMBRE` hace que el select de médicos muestre “ESPECIALIDAD”.

---

## 8. Selects de Base UI

Los `<SelectValue>` necesitan que el `Select` reciba **`items`** (mapa valor → etiqueta) para mostrar
el texto del valor seleccionado; si no, muestran el ID. Ejemplo:

```tsx
<Select
  value={medicoId}
  onValueChange={seleccionarMedico}
  items={Object.fromEntries(medicos.map((m) => [String(m.id), m.nombreCompleto]))}
>
  <SelectTrigger><SelectValue placeholder="Seleccionar médico…" /></SelectTrigger>
  <SelectContent>
    {medicos.map((m) => <SelectItem key={m.id} value={String(m.id)}>{m.nombreCompleto}</SelectItem>)}
  </SelectContent>
</Select>
```

---

## 9. Estados (mapeo con Oracle)

`src/lib/domain/estados.ts`:

| Dominio | IDs en Oracle |
| --- | --- |
| Cita `PROGRAMADA` | `3`, `23` |
| Cita `COMPLETADA` | `4` |
| Cita `CANCELADA` | `5`, `24` |
| Receta `PENDIENTE` | `29` (detalle `33`) |
| Receta `PARCIAL` | `30` (detalle `34`) |
| Receta `DISPENSADA` | `31` (detalle `35`) |
| Receta `ANULADA` | `32` (detalle `36`) |

---

## 10. Cómo agregar una nueva operación (receta)

Ejemplo: “registrar consulta” (ya existe, sirve de guía).

1. **Tipo** en `src/lib/domain/types.ts` (`ConsultaInput`, método en `AppRepository`).
2. **Backend** (`PLSQLBACK`): paquete/procedimiento o reutilizar uno; exponer `PRO_...`.
3. **Repositorio Oracle** (`src/lib/data/oracle/repository.ts`): implementar el método con
   `withOracleConnection` + `BEGIN ...; END;` y mapear errores.
4. **Repositorio mock** (`src/lib/data/mock/repository.ts`): simular la operación para la demo.
5. **Server Action** (`src/app/actions/...`): `requireRol`, zod, llamada al repositorio,
   `revalidatePath` y `ActionResult`.
6. **UI**: formulario/botón que invoque la acción y muestre `toast` de éxito/error.
7. **Verificar**: `pnpm typecheck`, `pnpm lint`, `pnpm build` y probar con `DATA_SOURCE=mock` y
   `DATA_SOURCE=oracle`.

---

## 11. Configuración y ejecución

`.env.local`:

```env
DATA_SOURCE=oracle            # o mock
ORACLE_USER=PROYECTOPLSQL
ORACLE_PASSWORD=TU_CLAVE      # clave real en .env.local (no se versiona)
ORACLE_CONNECT_STRING=localhost:1521/XE
AUTH_SECRET=<cadena aleatoria de 32 bytes en hex>
```

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm typecheck
pnpm lint
pnpm build
pnpm db:check     # prueba la conexión Oracle
```

Credenciales de **login**: `ADMIN`, `RECEPCION`, `AUDITOR`, `FARMACEUTICO01`, `dr.jhon.cano`,
`sergio.rivera` — clave `NuevaPassword1`. En mock: `admin.demo`, `medico.demo`, etc. — clave `demo1234`.
La clave de **conexión a Oracle** (`ORACLE_PASSWORD`) es distinta y vive en `.env.local`.

---

## 12. Problemas frecuentes

| Síntoma | Causa / solución |
| --- | --- |
| Todo redirige a `/login` | Cookie de sesión ausente/expirada o `AUTH_SECRET` cambió |
| `/sin-acceso` inesperado | El rol de la sesión no tiene la ruta en `access.ts` |
| El dashboard sale vacío en Oracle | `DATA_SOURCE=mock` o tablas sin datos |
| “Ese horario acaba de ser ocupado” | `ORA-20010`: el bloque se llenó entre la carga y el envío |
| “La hora debe iniciar en un cupo…” | `ORA-20015`: hora no alineada a 90 min o fuera del bloque |
| El select muestra `8`/`64` | Falta `items` en el `Select` (Base UI) |
| Se ve “ESPECIALIDAD” como texto | El backend usó `NOMBRE` en vez de `VALOR` del catálogo |
| `ORA-01017` en `db:check` | Usuario/clave incorrectos; ajustar `.env.local` |
