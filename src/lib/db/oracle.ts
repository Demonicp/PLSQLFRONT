import "server-only";

import oracledb, { OUT_FORMAT_OBJECT, createPool } from "oracledb";
import type { Connection, Pool } from "oracledb";
import type { DataSource } from "@/lib/domain/types";

oracledb.outFormat = OUT_FORMAT_OBJECT;

type OracleGlobal = typeof globalThis & {
  __medicitasOraclePool?: Pool;
};

const globalForOracle = globalThis as OracleGlobal;

export function getDataSource(): DataSource {
  return process.env.DATA_SOURCE?.toLowerCase() === "oracle" ? "oracle" : "mock";
}

export function isOracleConfigured(): boolean {
  return Boolean(
    process.env.ORACLE_USER &&
      process.env.ORACLE_PASSWORD &&
      process.env.ORACLE_CONNECT_STRING
  );
}

export async function getOraclePool(): Promise<Pool> {
  if (globalForOracle.__medicitasOraclePool) {
    return globalForOracle.__medicitasOraclePool;
  }

  if (!isOracleConfigured()) {
    throw new Error(
      "Oracle no está configurado. Completa ORACLE_USER, ORACLE_PASSWORD y ORACLE_CONNECT_STRING en .env.local."
    );
  }

  const pool = await createPool({
    user: process.env.ORACLE_USER,
    password: process.env.ORACLE_PASSWORD,
    connectString: process.env.ORACLE_CONNECT_STRING,
    poolMin: Number(process.env.ORACLE_POOL_MIN ?? 1),
    poolMax: Number(process.env.ORACLE_POOL_MAX ?? 4),
    poolIncrement: 1,
    poolTimeout: 60,
    queueTimeout: 15000,
  });

  globalForOracle.__medicitasOraclePool = pool;
  return pool;
}

export async function withOracleConnection<T>(
  work: (connection: Connection) => Promise<T>
): Promise<T> {
  const pool = await getOraclePool();
  const connection = await pool.getConnection();
  try {
    return await work(connection);
  } finally {
    await connection.close();
  }
}

export async function checkOracleConnection(): Promise<{
  ok: boolean;
  user?: string;
  service?: string;
  version?: string;
  error?: string;
}> {
  try {
    const result = await withOracleConnection(async (connection) => {
      const response = await connection.execute<{
        USUARIO: string;
        VERSION: string;
      }>(
        `SELECT USER AS USUARIO, VERSION AS VERSION FROM PRODUCT_COMPONENT_VERSION WHERE PRODUCT LIKE 'Oracle Database%' FETCH FIRST 1 ROWS ONLY`
      );
      return response.rows?.[0];
    });

    return {
      ok: true,
      user: result?.USUARIO,
      service: process.env.ORACLE_CONNECT_STRING,
      version: result?.VERSION,
    };
  } catch (error) {
    return {
      ok: false,
      service: process.env.ORACLE_CONNECT_STRING,
      error: error instanceof Error ? error.message : "Error desconocido al conectar Oracle",
    };
  }
}

export async function closeOraclePool(): Promise<void> {
  if (!globalForOracle.__medicitasOraclePool) return;
  await globalForOracle.__medicitasOraclePool.close(10);
  globalForOracle.__medicitasOraclePool = undefined;
}
