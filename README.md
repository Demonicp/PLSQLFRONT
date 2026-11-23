# MediCitas · Frontend

Aplicación web para la gestión de citas médicas del proyecto **PL/SQL** (Oracle XE local). Construida con **Next.js 16** (App Router), **React 19**, **Tailwind CSS 4** y componentes **shadcn/ui** (estilo `base-nova`, basado en Base UI).

## Requisitos

- Node.js 24.x
- pnpm 11.x (**solo pnpm**: no usar npm, npx, yarn ni bun)
- Opcional: Oracle XE local con el esquema `PROYECTOPLSQL` para lecturas reales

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

- **mock**: datos simulados en memoria (`src/lib/data/mock/`). Las escrituras (crear/cancelar cita, registrar consulta, emitir y dispensar recetas) funcionan y se registran en auditoría. El estado se restablece al recargar el servidor o desde el menú de usuario → *Reiniciar datos demo*.
- **oracle**: lecturas reales por `SELECT` sobre las tablas `TBL_*`. Las escrituras lanzan un error amigable porque todavía no existen los paquetes PL/SQL del backend.

Configura las variables copiando el archivo de ejemplo:

```bash
cp .env.local.example .env.local
```

Luego completa `ORACLE_PASSWORD` y ejecuta `pnpm db:check`. Más detalle en [`docs/ORACLE_NEXTJS.md`](docs/ORACLE_NEXTJS.md).

## Funcionalidades

| Ruta | Pantalla |
| --- | --- |
| `/` | Dashboard con KPIs, gráficas y alertas |
| `/login` | Login visual (sin autenticación real) |
| `/citas`, `/citas/nueva` | Gestión y agendado de citas |
| `/citas/cancelacion-masiva` | Cancelar todas las citas de un médico en una fecha |
| `/agendas` | Disponibilidad de cupos por día |
| `/consultas`, `/consultas/nueva` | Registro de consultas |
| `/historias`, `/historias/[id]` | Historias clínicas y su detalle |
| `/recetas`, `/recetas/nueva`, `/recetas/[id]` | Prescripciones médicas |
| `/farmacia` | Inventario y dispensación de recetas |
| `/pacientes`, `/medicos` | Directorios |
| `/reportes` | Indicadores con rango de fechas |
| `/auditoria` | Trazabilidad de acciones |
| `/seguridad` | Matriz de roles y permisos |

## Roles de vista previa

El selector del encabezado cambia la cookie `medicitas_preview_role` y filtra el menú lateral.
Roles: `PACIENTE`, `MEDICO`, `RECEPCION`, `FARMACEUTICO`, `ADMIN`, `AUDITOR`.
**No hay autenticación**: todas las rutas siguen siendo accesibles escribiendo la URL.

## Estructura

```
src/
  app/
    (app)/      rutas protegidas visualmente + AppShell
    (auth)/     login
    actions/    Server Actions (zod + revalidatePath)
    api/health  diagnóstico
  components/
    common/     tabla, KPI, badges, empty states
    layout/     sidebar, topbar, navegación, selector de rol
    citas|consultas|historias|recetas|farmacia|reportes|…
    ui/         shadcn (Base UI)
  lib/
    data/       mock y oracle repository + fixtures
    db/         pool Oracle (thin)
    domain/     tipos, estados, roles
    format.ts   fechas America/Bogota
scripts/
  check-db.mjs  verificación de Oracle
docs/
  ORACLE_NEXTJS.md
```
