import { checkOracleConnection, getDataSource, isOracleConfigured } from "@/lib/db/oracle";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const mode = getDataSource();
  const configured = isOracleConfigured();

  const oracle = configured
    ? await checkOracleConnection()
    : {
        ok: false,
        error: "Faltan ORACLE_USER, ORACLE_PASSWORD o ORACLE_CONNECT_STRING en .env.local.",
      };

  return Response.json({
    ok: true,
    app: "MediCitas",
    mode,
    oracle: {
      configured,
      ...oracle,
    },
    timestamp: new Date().toISOString(),
  });
}
