declare module "oracledb" {
  export interface PoolAttributes {
    user?: string;
    password?: string;
    connectString?: string;
    poolMin?: number;
    poolMax?: number;
    poolIncrement?: number;
    poolTimeout?: number;
    queueTimeout?: number;
  }

  export interface ExecuteOptions {
    outFormat?: number;
    fetchInfo?: Record<string, { type?: number }>;
    maxRows?: number;
    autoCommit?: boolean;
  }

  export interface ExecuteResult<Row = unknown> {
    rows?: Row[];
    metaData?: Array<{ name?: string }>;
    outBinds?: Record<string, unknown>;
    affectedRows?: number;
    rowsAffected?: number;
  }

  export interface Connection {
    execute<Row = unknown>(
      sql: string,
      parameters?: unknown,
      options?: ExecuteOptions
    ): Promise<ExecuteResult<Row>>;
    close(force?: boolean): Promise<void>;
  }

  export interface Pool {
    getConnection(): Promise<Connection>;
    close(force?: number): Promise<void>;
  }

  export function createPool(attributes: PoolAttributes): Promise<Pool>;

  export const OUT_FORMAT_OBJECT: number;
  export const OUT_FORMAT_ARRAY: number;

  const oracledb: {
    outFormat: number;
    OUT_FORMAT_OBJECT: number;
    OUT_FORMAT_ARRAY: number;
    createPool: typeof createPool;
  };
  export default oracledb;
}
