// Aplica as migrations da pasta /drizzle no banco. Roda automaticamente no build da Vercel.
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

// Para migrations, prefere a conexão direta (sem pooler).
const order = ["DATABASE_URL_UNPOOLED", "POSTGRES_URL_NON_POOLING", "DATABASE_URL", "POSTGRES_URL", "POSTGRES_PRISMA_URL"];
let key = order.find((k) => process.env[k]?.trim());
if (!key) key = Object.keys(process.env).filter((k) => /_(DATABASE_URL_UNPOOLED|DATABASE_URL|POSTGRES_URL)$/.test(k) && process.env[k]?.trim()).sort()[0];
const url = key && process.env[key].trim();

if (!url) {
  console.error("✗ Nenhuma variável de banco encontrada (DATABASE_URL / POSTGRES_URL). Conecte o banco Neon ao projeto antes do build.");
  process.exit(1);
}

const runtimeOk = ["DATABASE_URL", "POSTGRES_URL", "DATABASE_URL_UNPOOLED"].some((k) => process.env[k]?.trim());
console.log(`→ Migrations usando ${key}`);
if (!runtimeOk) console.warn("⚠ DATABASE_URL não está definida: confira as Environment Variables do projeto.");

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
