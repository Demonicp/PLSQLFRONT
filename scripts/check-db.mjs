import { existsSync } from "node:fs";
import oracledb from "oracledb";

if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

const required = ["ORACLE_USER", "ORACLE_PASSWORD", "ORACLE_CONNECT_STRING"];
const missing = required.filter((key) => !process.env[key]);

console.log("");
console.log("MediCitas · verificación de Oracle");
console.log("-----------------------------------");
console.log(`Modo de datos : ${process.env.DATA_SOURCE ?? "mock"}`);
console.log(`Usuario       : ${process.env.ORACLE_USER ?? "(sin configurar)"}`);
console.log(`Conexión      : ${process.env.ORACLE_CONNECT_STRING ?? "(sin configurar)"}`);

if (missing.length > 0) {
  console.error("");
  console.error(`Faltan variables en .env.local: ${missing.join(", ")}`);
  console.error("Copia .env.local.example, completa la contraseña y vuelve a ejecutar pnpm db:check.");
  process.exitCode = 1;
} else {
  let connection;
  try {
    connection = await oracledb.getConnection({
      user: process.env.ORACLE_USER,
      password: process.env.ORACLE_PASSWORD,
      connectString: process.env.ORACLE_CONNECT_STRING,
    });

    const identity = await connection.execute(
      `SELECT USER, SYS_CONTEXT('USERENV','DB_NAME') AS DB_NAME, SYS_CONTEXT('USERENV','CON_NAME') AS CON_NAME FROM DUAL`
    );
    const [user, dbName, conName] = identity.rows[0];

    const tables = [
      "TBL_PACIENTES",
      "TBL_MEDICOS",
      "TBL_AGENDAS_MEDICOS",
      "TBL_CITAS",
      "TBL_HISTORIAS_CLINICAS",
      "TBL_RECETAS_MEDICAS",
      "TBL_MEDICAMENTOS",
      "LOG_AUDITORIA",
    ];

    console.log("");
    console.log(`Conexión OK   : ${user} @ ${dbName} (${conName})`);
    console.log("");
    console.log("Tabla                         Filas");
    console.log("----------------------------  -----");

    for (const table of tables) {
      try {
        const result = await connection.execute(`SELECT COUNT(*) FROM ${table}`);
        console.log(`${table.padEnd(28)}  ${String(result.rows[0][0]).padStart(5)}`);
      } catch (error) {
        console.log(`${table.padEnd(28)}  ERROR`);
        console.log(`  ${error.message}`);
      }
    }

    const packages = await connection.execute(
      `SELECT COUNT(*) FROM USER_OBJECTS WHERE OBJECT_TYPE IN ('PACKAGE', 'PROCEDURE', 'FUNCTION', 'TRIGGER')`
    );
    console.log("");
    console.log(`Objetos PL/SQL en el esquema : ${packages.rows[0][0]}`);
    console.log("Si es 0, las escrituras seguirán simuladas hasta que se implemente el back PL/SQL.");
    console.log("");
    console.log("Conexión verificada. Puedes usar DATA_SOURCE=oracle para lecturas reales.");
  } catch (error) {
    console.error("");
    console.error("No se pudo conectar a Oracle.");
    console.error(error instanceof Error ? error.message : error);
    console.error("");
    console.error("Revisa: servicio OracleServiceXE, listener 1521, contraseña y connect string.");
    process.exitCode = 1;
  } finally {
    if (connection) await connection.close();
  }
}
