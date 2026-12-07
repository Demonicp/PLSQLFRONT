# MediCitas · Frontend

Aplicación web para la gestión de citas médicas del proyecto **PL/SQL** (Oracle XE local). Construida con **Next.js 16** (App Router), **React 19**, **Tailwind CSS 4** y componentes **shadcn/ui** (estilo `base-nova`, basado en Base UI).

## Requisitos

- Node.js 24.x
- pnpm 11.x (**solo pnpm**: no usar npm, npx, yarn ni bun)
- Oracle XE local con el esquema `PROYECTOPLSQL` (login por roles, citas, consultas y recetas reales)

## Arranque

```bash
pnpm install
pnpm dev
```

Abre [http://localhost:3000](http://localhost:3000).

| Comando | Descripción |
| --- | --- |
| `pnpm dev` | Servidor de desarrollo (Turbopack) |
| `pnpm build` | Build de producción |
| `pnpm start` | Sirve el build de producción |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm db:check` | Verifica la conexión a Oracle y cuenta filas |

## Modos de datos

| Variable | Valores | Comportamiento |
| --- | --- | --- |
| `DATA_SOURCE` | `mock` (por defecto) / `oracle` | Origen de los datos |

- **mock**: datos simulados en memoria (`src/lib/data/mock/`). Todas las acciones funcionan y se registran en auditoría. El estado se restablece al recargar el servidor o desde el menú de usuario → *Reiniciar datos demo*.
- **oracle**: datos reales. Login, citas, consultas, recetas y cancelación masiva llaman a `PKG_SEGURIDAD`, `PKG_CITAS`, `PKG_HISTORIA` y `PKG_FARMACIA`. Las recetas se dispensan parcial o completamente y descuentan stock; la cancelación masiva (HU09) es solo para `ADMIN`.

Configura las variables copiando el archivo de ejemplo:

```bash
cp .env.local.example .env.local
```

Completa `ORACLE_PASSWORD` y `AUTH_SECRET`, y ejecuta `pnpm db:check`. Más detalle en [`docs/ORACLE_NEXTJS.md`](docs/ORACLE_NEXTJS.md).

### Credenciales de prueba (login)

| Rol | Usuario | Clave |
| --- | --- | --- |
| Administrador | `ADMIN` | `NuevaPassword1` |
| Recepción | `RECEPCION` | `NuevaPassword1` |
| Médico | `dr.jhon.cano` | `NuevaPassword1` |
| Paciente | `sergio.rivera` | `NuevaPassword1` |
| Farmacéutico | `FARMACEUTICO01` | `NuevaPassword1` |
| Auditor | `AUDITOR` | `NuevaPassword1` |

> `NuevaPassword1` es la clave de **login** de todos los usuarios demo. La clave de **conexión a
> Oracle** (`ORACLE_PASSWORD`) es distinta y vive en `.env.local` (no se versiona).

En modo `mock`: `admin.demo`, `medico.demo`, `paciente.demo`, `farmaceutico.demo`, `recepcion.demo`, `auditor.demo` — clave `demo1234`.

## Funcionalidades

| Ruta | Pantalla |
| --- | --- |
| `/` | Dashboard con KPIs, gráficas y alertas |
| `/login` | Inicio de sesión por roles |
| `/citas`, `/citas/nueva` | Gestión y agendado por hora de inicio (citas de 1.5 h) |
| `/citas/cancelacion-masiva` | Cancelar todas las citas de un médico en una fecha (solo `ADMIN`) |
| `/agendas` | Bloques de jornada y cupos de 1.5 h por día |
| `/consultas`, `/consultas/nueva` | Registro de consultas |
| `/historias`, `/historias/[id]` | Historias clínicas y su detalle |
| `/recetas`, `/recetas/nueva`, `/recetas/[id]` | Prescripciones: emitir, dispensar parcial/completa y anular |
| `/farmacia` | Inventario, dispensación parcial/completa y alertas de stock |
| `/pacientes`, `/medicos` | Directorios |
| `/reportes` | Indicadores con rango de fechas |
| `/auditoria` | Trazabilidad de acciones |
| `/seguridad` | Matriz de roles y permisos |

## Autenticación y roles

El login valida contra `TBL_USUARIOS` mediante `PKG_SEGURIDAD.PRO_INICIAR_SESION` (contraseña con
SHA-256 y bloqueo tras 3 intentos fallidos). La sesión se guarda en la cookie firmada con HMAC
`medicitas_session` (`src/lib/auth/token.ts`).

- `src/proxy.ts` (en Next 16 el middleware se llama *Proxy*) redirige a `/login` si no hay sesión y a
  `/sin-acceso` si el rol no tiene permiso para la ruta.
- Cada *Server Action* vuelve a validar el rol con `requireRol` (`src/lib/auth/dal.ts`).
- Roles: `PACIENTE`, `MEDICO`, `RECEPCION`, `FARMACEUTICO`, `ADMIN`, `AUDITOR`.

## Estructura

```
src/
  proxy.ts      gate de sesión y permisos (Next 16 Proxy)
  app/
    (app)/      rutas autenticadas + AppShell + /sin-acceso
    (auth)/     login
    actions/    Server Actions (zod + requireRol + revalidatePath)
    api/health  diagnóstico
  components/
    common/     tabla, KPI, badges, empty states
    layout/     sidebar, topbar, navegación
    citas|consultas|historias|recetas|farmacia|reportes|…
    ui/         shadcn (Base UI)
  lib/
    auth/       token HMAC, sesión, matriz de acceso, DAL
    data/       mock y oracle repository + fixtures
    db/         pool Oracle (thin)
    domain/     tipos, estados, roles
    format.ts   fechas America/Bogota
scripts/
  check-db.mjs  verificación de Oracle
docs/
  ARQUITECTURA.md    # flujo frontend → Server Actions → Oracle
  ORACLE_NEXTJS.md
```

## Documentación

- [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md): cómo se comunican el frontend y el backend (Server Actions, repositorios, sesión, parámetros y errores).
- [`docs/ORACLE_NEXTJS.md`](docs/ORACLE_NEXTJS.md): conexión con Oracle, variables de entorno, tablas y diagnóstico.
- [`../PLSQLBACK/README.md`](../PLSQLBACK/README.md): estructura del backend PL/SQL, despliegue y pruebas.

## Backend PL/SQL

Los scripts viven en `../PLSQLBACK` (`01_ddl`, `02_paquetes`, `03_procedimientos`, `04_triggers`,
`05_datos`, `99_pruebas`). Orden de despliegue: `CreacioProyecto.sql` → `02_secuencias.sql` →
`PRO_REG_AUDITORIA` → `PKG_SEGURIDAD` → `PKG_CITAS` → `PKG_HISTORIA` → `PKG_FARMACIA` →
triggers (incluye HU06) → `datos.sql` + `03_medicamentos.sql` + `04_historias_recetas.sql` → pruebas.
