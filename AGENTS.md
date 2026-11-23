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
- No hay autenticación ni guards. Todas las rutas son accesibles; el rol solo es una vista previa visual controlada por la cookie `medicitas_preview_role`.
- Las escrituras en modo Oracle lanzan un error amigable hasta que existan los paquetes PL/SQL; las de mock sí funcionan.
- UI con shadcn estilo **base-nova**: los componentes usan `@base-ui/react`, no Radix. Los triggers no-botón (`DropdownMenuItem`, `SelectTrigger`, `SheetTrigger`, etc.) reciben la prop `render={<Link … />}` en vez de `asChild`.
- Para navegar con aspecto de botón usar `ButtonLink` (`@/components/ui/button-link`), nunca `<Button render={<Link … />}>` (Base UI exige `nativeButton` y emite warning de consola).
- `Select.onValueChange` entrega `string | null`: siempre manejar el `null`.
- Estilos con Tailwind v4 y variables CSS en `src/app/globals.css` (paleta teal/azul).
- Fechas en `America/Bogota` mediante `src/lib/format.ts`; nunca formatear fechas a mano.

