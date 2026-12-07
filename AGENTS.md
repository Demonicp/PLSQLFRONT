<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Reglas del proyecto MediCitas

- **Solo pnpm.** No usar `npm`, `npx`, `yarn` ni `bun` para instalar, ejecutar o generar código.
- Comandos válidos: `pnpm dev`, `pnpm build`, `pnpm start`, `pnpm lint`, `pnpm typecheck`, `pnpm db:check`.
- Antes de terminar cualquier tarea ejecutar `pnpm typecheck` y `pnpm lint` (idealmente también `pnpm build`).
- Arquitectura de datos: `src/lib/data/index.ts` expone `getRepository()` según `DATA_SOURCE` (`mock` por defecto, `oracle` para lecturas reales).
- Autenticación real por roles: `PKG_SEGURIDAD.PRO_INICIAR_SESION` valida SHA-256 y bloquea la cuenta tras 3 fallos. La sesión va en la cookie firmada `medicitas_session`; `src/proxy.ts` aplica la matriz de `src/lib/auth/access.ts` y cada Server Action vuelve a validar con `requireRol`.
- Roles con identidad: `PACIENTE`/`MEDICO`/`FARMACEUTICO` usan `sesion.idEntidad`; las lecturas se filtran por ella y las acciones validan propiedad (no confiar en los IDs del formulario). Un paciente solo agenda/cancela para sí; un médico solo su agenda, consultas y recetas; recepción/admin todo; farmacéutico solo farmacia/recetas; auditor solo reportes, auditoría y seguridad.
- En Next 16 el middleware se llama **Proxy**: usar `src/proxy.ts` (runtime Node). No crear `middleware.ts`.
- Modo Oracle: login, citas (HU01/HU02/HU09), consultas (HU03) y recetas (HU05) usan `PKG_SEGURIDAD`/`PKG_CITAS`/`PKG_HISTORIA`/`PKG_FARMACIA`. La cancelación masiva (HU09) es solo para `ADMIN` y el paquete `PKG_CITAS.PRO_CANCELAR_CITAS_MEDICO` vuelve a validar el actor contra `TBL_USUARIOS`.
- Recetas (HU05): cabecera `29` emitida, `30` parcial, `31` dispensada, `32` anulada; detalle `33` pendiente, `34` parcial, `35` dispensado, `36` anulado. El médico emite y anula sus recetas; el farmacéutico/admin dispensa (parcial o completa); el paciente solo consulta. El stock se descuenta al dispensar con `FOR UPDATE`; HU06 registra `STOCK_BAJO`/`STOCK_AGOTADO` en `LOG_AUDITORIA`.
- Nomenclatura PL/SQL: `PRO_` procedimientos, `TRG_` triggers, `SEQ_` secuencias, `EXC_` excepciones, `v_` variables locales y `vn_`/`vs_` parámetros de entrada en minúscula.
- Agenda = bloque horario (`TBL_AGENDAS_MEDICOS`) con varias citas de 1 h 30 min (`PKG_CITAS.C_DURACION_MINUTOS = 90`). La disponibilidad son los inicios alineados a 90 min sin cruce de citas activas; no crear `TRG_AGENDA_POR_CITA` (un trigger de fila no puede consultar `TBL_CITAS` por tabla mutante).
- UI con shadcn estilo **base-nova**: los componentes usan `@base-ui/react`, no Radix. Los triggers no-botón (`DropdownMenuItem`, `SelectTrigger`, `SheetTrigger`, etc.) reciben la prop `render={<Link … />}` en vez de `asChild`.
- Para navegar con aspecto de botón usar `ButtonLink` (`@/components/ui/button-link`), nunca `<Button render={<Link … />}>` (Base UI exige `nativeButton` y emite warning de consola).
- `Select.onValueChange` entrega `string | null`: siempre manejar el `null`.
- Estilos con Tailwind v4 y variables CSS en `src/app/globals.css` (paleta teal/azul).
- Fechas en `America/Bogota` mediante `src/lib/format.ts`; nunca formatear fechas a mano.

