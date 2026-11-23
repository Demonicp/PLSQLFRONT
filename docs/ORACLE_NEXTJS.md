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
| `ORACLE_PASSWORD` | *(secreto)* | Contraseña del usuario |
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
| Dashboard, listas, filtros, reportes | ✅ | ✅ (lecturas `SELECT`) |
| Detalle de cita / historia / receta | ✅ | ✅ |
| Crear cita | ✅ | ❌ mensaje amigable |
| Cancelar cita / cancelación masiva | ✅ | ❌ |
| Registrar consulta | ✅ | ❌ |
| Emitir receta | ✅ | ❌ |
| Dispensar receta (descuenta stock) | ✅ | ❌ |
| Auditoría | ✅ | ✅ (lectura de `LOG_AUDITORIA`) |

Las escrituras están bloqueadas en modo Oracle **a propósito**: todavía no existen los paquetes
PL/SQL del backend. En cuanto se implementen, basta con reemplazar los métodos de
`src/lib/data/oracle/repository.ts` (`crearCita`, `cancelarCita`, `registrarConsulta`,
`crearReceta`, `dispensarReceta`, `cancelarCitas`) por llamadas `BEGIN … END;` usando
`connection.execute`.

## 6. Tablas utilizadas

| Tabla | Uso en la UI |
| --- | --- |
| `TBL_PARAMETROS` | Catálogos: especialidades, géneros, grupos sanguíneos |
| `TBL_USUARIOS` | Cuentas (pendiente para autenticación real) |
| `TBL_PACIENTES` | Directorio de pacientes |
| `TBL_MEDICOS` | Directorio de médicos y especialidad |
| `TBL_AGENDAS_MEDICOS` | Cupos disponibles por fecha y hora |
| `TBL_CITAS` | Citas médicas (`3` programada, `4` completada, `5` cancelada) |
| `TBL_HISTORIAS_CLINICAS` | Diagnóstico y notas de cada atención |
| `TBL_RECETAS_MEDICAS` | Cabecera de las recetas |
| `TBL_DETALLES_RECETAS` | Medicamentos de cada receta y cantidad pendiente |
| `TBL_MEDICAMENTOS` | Inventario de farmacia |
| `LOG_AUDITORIA` | Trazabilidad de acciones |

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
- Antes de producción hay que añadir autenticación real (`TBL_USUARIOS`) y validar permisos
  **dentro** de cada Server Action, no solo ocultando el menú.
- Revisa `pnpm lint` y `pnpm typecheck` después de cualquier cambio en la capa Oracle.
