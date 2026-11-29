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

  export interface BindDefinition {
    dir?: number;
    type?: number;
    maxSize?: number;
    val?: unknown;
  }

  export const BIND_IN: number;
  export const BIND_OUT: number;
  export const BIND_INOUT: number;
  export const STRING: number;
  export const NUMBER: number;
  export const DATE: number;

  export const OUT_FORMAT_OBJECT: number;
  export const OUT_FORMAT_ARRAY: number;

  const oracledb: {
    outFormat: number;
    OUT_FORMAT_OBJECT: number;
    OUT_FORMAT_ARRAY: number;
    BIND_IN: number;
    BIND_OUT: number;
    BIND_INOUT: number;
    STRING: number;
    NUMBER: number;
    DATE: number;
    createPool: typeof createPool;
  };
  export default oracledb;
}
