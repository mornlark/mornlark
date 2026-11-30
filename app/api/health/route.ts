import { connection } from "next/server";
import { getDatabaseTime } from "@/lib/database";

const headers = { "Cache-Control": "no-store" };

function unavailable(message: string) {
  return Response.json({ ok: false, message }, { status: 503, headers });
}

export async function GET() {
  await connection();
  const url = process.env.DATABASE_URL;
  if (!url) return unavailable("Set DATABASE_URL on the Next.js server and try again.");

  try {
    const checkedAt = await getDatabaseTime(url);
    return Response.json({ ok: true, checkedAt }, { headers });
  } catch (error) {
    const { code } = error as NodeJS.ErrnoException;
    console.error("PostgreSQL connection check failed", code);
    if (code === "28P01") return unavailable("PostgreSQL rejected the username or password.");
    if (code === "3D000") return unavailable("Check the database name in DATABASE_URL.");
    return unavailable("Check DATABASE_URL and the server’s network connection to Cloud SQL.");
  }
}
