// Aplica as migrations da pasta /drizzle no banco. Roda automaticamente no build da Vercel.
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.error("✗ DATABASE_URL não definida. Configure o banco antes do build.");
  process.exit(1);
}

const client = postgres(url, { max: 1, prepare: false, onnotice: () => {} });
try {
  await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
  console.log("✓ Banco de dados atualizado");
} catch (err) {
  console.error("✗ Falha ao aplicar migrations:", err);
  process.exit(1);
} finally {
  await client.end();
}
