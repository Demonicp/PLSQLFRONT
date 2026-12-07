# Conexión Oracle ↔ Next.js

Guía para pasar de los datos de demostración (`mock`) a lecturas reales de la base de datos del
proyecto PL/SQL.

## 1. Requisitos

- Oracle Database XE corriendo localmente (servicio `XE`, listener en el puerto `1521`).
- Esquema `PROYECTOPLSQL` creado con `CreacioProyecto.sql` (y opcionalmente `datos.sql`).
- Node.js 24 + pnpm. **No hace falta Instant Client**: `oracledb` trabaja en modo *thin* puro.

Verifica el listener antes de continuar:

```bash
lsnrctl status
```

## 2. Variables de entorno

Copia el archivo de ejemplo y completa la contraseña:

```bash
cp .env.local.example .env.local
```

| Variable | Ejemplo | Descripción |
| --- | --- | --- |
| `DATA_SOURCE` | `mock` \| `oracle` | Origen de datos de la aplicación |
| `ORACLE_USER` | `PROYECTOPLSQL` | Usuario del esquema |
| `ORACLE_PASSWORD` | *(secreto, en `.env.local`)* | Contraseña del usuario Oracle (no se versiona) |
| `ORACLE_CONNECT_STRING` | `localhost:1521/XE` | Host, puerto y servicio |
| `ORACLE_POOL_MIN` | `1` | Conexiones mínimas del pool |
| `ORACLE_POOL_MAX` | `4` | Conexiones máximas del pool |

> `.env.local` está en `.gitignore`. **Nunca** subas contraseñas al repositorio; `.env.local.example`
> sí se versiona y solo lleva valores de ejemplo.

## 3. Verificar la conexión

```bash
pnpm db:check
```

El script (`scripts/check-db.mjs`) muestra:

- variables detectadas,
- usuario y connect string,
- si la conexión funciona (`USER`, nombre de base y service),
- número de filas de cada tabla `TBL_*` y `LOG_AUDITORIA`,
- cuántos objetos PL/SQL (packages, procedures, funciones, triggers) hay en el esquema.

Si sale `Faltan variables`, completa `ORACLE_PASSWORD` y vuelve a ejecutar.

También hay un endpoint de diagnóstico: [http://localhost:3000/api/health](http://localhost:3000/api/health).

## 4. Activar el modo Oracle

En `.env.local`:

```env
DATA_SOURCE=oracle
```

Reinicia el servidor (`pnpm dev` o `pnpm start`). El indicador del encabezado y del sidebar cambia
de **Demo** a **Oracle**, y las pantallas empiezan a leer datos reales.

Para volver a la demo:

```env
DATA_SOURCE=mock
```

## 5. Qué funciona en cada modo

| Función | `mock` | `oracle` |
| --- | --- | --- |
| Login por roles | ✅ | ✅ `PKG_SEGURIDAD.PRO_INICIAR_SESION` |
| Dashboard, listas, filtros, reportes | ✅ | ✅ (lecturas `SELECT`) |
| Detalle de cita / historia / receta | ✅ | ✅ |
| Crear cita (HU01) | ✅ | ✅ `PKG_CITAS.PRO_RESERVAR_CITA` |
| Cancelar cita (HU02) | ✅ | ✅ `PKG_CITAS.PRO_CANCELAR_CITA` |
| Cancelación masiva (HU09, solo ADMIN) | ✅ | ✅ `PKG_CITAS.PRO_CANCELAR_CITAS_MEDICO` |
| Registrar consulta (HU03) | ✅ | ✅ `PKG_HISTORIA.PRO_REGISTRAR_CONSULTA` |
| Emitir receta (HU05) | ✅ | ✅ `PKG_FARMACIA.PRO_EMITIR_RECETA` |
| Dispensar receta parcial/completa (HU05) | ✅ | ✅ `PKG_FARMACIA.PRO_DISPENSAR_RECETA` |
| Anular receta (HU05) | ✅ | ✅ `PKG_FARMACIA.PRO_ANULAR_RECETA` |
| Alerta de stock mínimo (HU06) | ✅ | ✅ `TRG_ALERTA_STOCK` |
| Auditoría | ✅ | ✅ (lectura de `LOG_AUDITORIA`) |

El login, las citas, las consultas, las recetas y la cancelación masiva están implementados en
PL/SQL. La cancelación masiva es solo para `ADMIN`.

## 6. Tablas utilizadas

| Tabla | Uso en la UI |
| --- | --- |
| `TBL_PARAMETROS` | Catálogos: estados, géneros, sangre, especialidades, categorías, documentos y tipo de entidad |
| `TBL_USUARIOS` | Cuentas con rol (`ID_TIPO_ENTIDAD`), intentos fallidos y último acceso |
| `TBL_PACIENTES` | Directorio de pacientes |
| `TBL_MEDICOS` | Directorio de médicos y especialidad |
| `TBL_AGENDAS_MEDICOS` | Bloques de jornada (`60` con cupo, `61` lleno, `62` cancelado, `63` vencido) |
| `TBL_CITAS` | Citas con hora propia de inicio/fin (`3` programada, `23` confirmada, `4` atendida, `5` cancelada, `24` no asistió) |
| `TBL_HISTORIAS_CLINICAS` | Diagnóstico y notas de cada atención |
| `TBL_RECETAS_MEDICAS` | Cabecera (`29` emitida, `30` parcial, `31` dispensada, `32` anulada) |
| `TBL_DETALLES_RECETAS` | Medicamentos (`33` pendiente, `34` parcial, `35` dispensado, `36` anulado) |
| `TBL_MEDICAMENTOS` | Inventario de farmacia (HU06 alerta de stock) |
| `LOG_AUDITORIA` | Trazabilidad (tabla sin dependencias) |

Cada agenda es un **bloque de atención** (por ejemplo 07:00–12:00) y cada cita dura **1 h 30 min**
(`PKG_CITAS.C_DURACION_MINUTOS = 90`). En ese bloque los cupos son 07:00–08:30, 08:30–10:00 y
10:00–11:30; de 11:30 a 12:00 no cabe otra cita. La disponibilidad son los inicios alineados a 90
minutos que no se cruzan con citas activas; el no-solapamiento se valida **por médico y fecha**
(`PKG_CITAS.PRO_RESERVAR_CITA` bloquea los bloques del día antes de insertar).

## 7. Arquitectura de la conexión

```
src/lib/db/oracle.ts          pool (oracledb.createPool) + helpers
src/lib/data/index.ts         getRepository() → mock | oracle
src/lib/data/oracle/…         SELECTs reales, mapeo a los tipos del dominio
src/lib/data/mock/…           seed en memoria para la demo
src/app/api/health/route.ts   comprobación HTTP
scripts/check-db.mjs          verificación desde la terminal
```

Detalles importantes:

- El pool se memoiza en `globalThis` para sobrevivir al hot reload de `next dev`.
- `serverExternalPackages: ["oracledb"]` en `next.config.ts` evita que Turbopack empaquete el
  módulo nativo/JS de Oracle.
- Todas las rutas usan `export const dynamic = "force-dynamic"`, así que cada petición lee datos
  actualizados (no hay caché estática de resultados).
- Las fechas se guardan/leen en ISO con desplazamiento `-05:00` (Bogotá) y se formatean con
  `src/lib/format.ts`.

## 8. Problemas frecuentes

| Error | Causa probable |
| --- | --- |
| `ORA-01017: invalid username/password` | Contraseña incorrecta o distinta de mayúsculas/minúsculas |
| `ORA-12514: listener does not currently know of service` | El servicio no es `XE`; revisa `lsnrctl status` |
| `ECONNREFUSED 1521` | Listener caído o puerto distinto |
| `Faltan variables en .env.local` | Falta `ORACLE_PASSWORD` |
| `getaddrinfo ENOTFOUND` | `ORACLE_CONNECT_STRING` mal escrito |
| Solo 0 en `Objetos PL/SQL` | Falta ejecutar `CreacioProyecto.sql` |
| Error al escribir en modo Oracle | Esperado: los paquetes PL/SQL aún no existen |

## 9. Seguridad

- Nunca imprimas ni registres la contraseña; el pool solo se crea con variables de entorno.
- La autenticación se valida en `PKG_SEGURIDAD` (SHA-256, bloqueo tras 3 intentos) y la sesión viaja
  en una cookie firmada con HMAC (`AUTH_SECRET`). Cambia `AUTH_SECRET` fuera de desarrollo.
- El Proxy hace una comprobación optimista; **la autorización real se repite** en el layout y en cada
  Server Action con `requireSesion`/`requireRol`.
- Revisa `pnpm lint` y `pnpm typecheck` después de cualquier cambio en la capa Oracle.
