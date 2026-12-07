/**
 * Descobre a URL do banco. A integração Neon/Vercel pode criar variáveis com
 * nomes diferentes (ou com prefixo), então testamos as mais comuns em ordem.
 */
const CANDIDATES = [
  "DATABASE_URL",
  "POSTGRES_URL",
  "DATABASE_URL_UNPOOLED",
  "POSTGRES_URL_NON_POOLING",
  "POSTGRES_PRISMA_URL",
];

export function findDatabaseUrl(): { key: string; url: string } | null {
  for (const key of CANDIDATES) {
    const url = process.env[key]?.trim();
    if (url) return { key, url };
  }
  // prefixo customizado na integração, ex.: STORAGE_DATABASE_URL
  const prefixed = Object.keys(process.env)
    .filter((k) => /_(DATABASE_URL|POSTGRES_URL)$/.test(k) && process.env[k]?.trim())
    .sort()[0];
  if (prefixed) return { key: prefixed, url: process.env[prefixed]!.trim() };
  return null;
}

export const DB_ENV_CANDIDATES = CANDIDATES;
