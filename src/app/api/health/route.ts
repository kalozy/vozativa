import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { DB_ENV_CANDIDATES, findDatabaseUrl } from "@/db/url";

export const dynamic = "force-dynamic";

/** Diagnóstico: mostra QUAIS variáveis existem (nunca os valores) e se o banco responde. */
export async function GET() {
  const env = Object.fromEntries(
    [...DB_ENV_CANDIDATES, "AUTH_SECRET", "LEADS_API_KEY"].map((k) => [k, Boolean(process.env[k]?.trim())]),
  );
  const found = findDatabaseUrl();
  let database: string;
  let host: string | null = null;
  try {
    if (found) host = new URL(found.url).hostname;
    await db.execute(sql`select 1 from users limit 1`);
    database = "ok";
  } catch (e) {
    const err = e as Error & { cause?: Error };
    database = `erro: ${err.cause?.message ?? err.message}`;
  }
  return NextResponse.json({ database, usando: found?.key ?? null, host, env });
}
