import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { findDatabaseUrl } from "./url";

function createDb() {
  const found = findDatabaseUrl();
  if (!found) {
    throw new Error(
      "Banco de dados não configurado: nenhuma variável DATABASE_URL / POSTGRES_URL encontrada no ambiente. " +
        "Na Vercel, conecte o banco Neon ao projeto (Storage) e faça um novo deploy.",
    );
  }
  const client = postgres(found.url, {
    prepare: false, // compatível com pooler (Neon / Supabase)
    max: 5,
    idle_timeout: 20,
    onnotice: () => {},
  });
  return drizzle(client, { schema });
}

type Database = ReturnType<typeof createDb>;

const globalForDb = globalThis as unknown as { vozAtivaDb?: Database };

function getDb(): Database {
  if (!globalForDb.vozAtivaDb) globalForDb.vozAtivaDb = createDb();
  return globalForDb.vozAtivaDb;
}

/** Conexão criada só no primeiro uso (lê as variáveis em tempo de execução). */
export const db = new Proxy({} as Database, {
  get(_, prop) {
    const real = getDb();
    const value = Reflect.get(real, prop, real);
    return typeof value === "function" ? value.bind(real) : value;
  },
});

export type DB = Database;
export type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];
export * from "./schema";
