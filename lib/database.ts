import "server-only";
import { Client } from "pg";

function connectionString(value: string) {
  if (process.env.K_SERVICE !== "mornlark-git" || process.env.PGSSLMODE || !/^postgres(?:ql)?:\/\//i.test(value)) {
    return value;
  }

  // pg accepts URLs with the host supplied only as a query parameter.
  const url = new URL(value.replace(/^(postgres(?:ql)?:\/\/[^/?#]*)@\//i, "$1@localhost/"));
  const host = url.searchParams.get("host") ?? decodeURIComponent(url.hostname);
  const hasTlsOptions = [...url.searchParams.keys()].some((key) => key.startsWith("ssl"));
  if (!host || host.startsWith("/") || hasTlsOptions) return value;

  // This deployment connects by private IP. Its dedicated CA identifies the instance.
  url.searchParams.set("uselibpqcompat", "true");
  url.searchParams.set("sslmode", "verify-ca");
  url.searchParams.set("sslrootcert", "/app/config/mornlark-cloud-sql-ca.crt");
  return url.toString();
}

export async function getDatabaseTime(databaseUrl: string) {
  const client = new Client({
    connectionString: connectionString(databaseUrl),
    connectionTimeoutMillis: 5000,
    query_timeout: 5000,
  });
  client.on("error", (error: NodeJS.ErrnoException) => {
    console.error("PostgreSQL connection interrupted", error.code);
  });

  try {
    await client.connect();
    const result = await client.query<{ checked_at: Date }>("SELECT CURRENT_TIMESTAMP AS checked_at");
    return result.rows[0].checked_at.toISOString();
  } finally {
    await client.end();
  }
}
