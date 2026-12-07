const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});

export const money = (v?: number | null) => brl.format(v ?? 0);

export function compactMoney(v?: number | null) {
  const n = v ?? 0;
  if (Math.abs(n) >= 1_000_000) return `R$ ${(n / 1_000_000).toFixed(1).replace(".", ",")} mi`;
  if (Math.abs(n) >= 10_000) return `R$ ${Math.round(n / 1000)} mil`;
  return money(n);
}

export function initials(name: string) {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}

export const onlyDigits = (s?: string | null) => (s ?? "").replace(/\D/g, "");

/** Link do WhatsApp; adiciona 55 quando o número parece brasileiro sem DDI */
export function whatsappLink(phone?: string | null, text?: string) {
  let d = onlyDigits(phone);
  if (!d) return null;
  if (d.length === 10 || d.length === 11) d = `55${d}`;
  return `https://wa.me/${d}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function formatPhone(phone?: string | null) {
  const d = onlyDigits(phone);
  const local = d.length > 11 && d.startsWith("55") ? d.slice(2) : d;
  if (local.length === 11) return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7)}`;
  if (local.length === 10) return `(${local.slice(0, 2)}) ${local.slice(2, 6)}-${local.slice(6)}`;
  return phone ?? "";
}

export function instagramHandle(v?: string | null) {
  if (!v) return null;
  const h = v.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/\/.*$/, "");
  return h || null;
}

export function pct(part: number, total: number) {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}

/** Lê número de formulário aceitando "12.000,50" ou "12000.5" */
export function parseMoney(v: FormDataEntryValue | null) {
  const s = String(v ?? "").trim();
  if (!s) return null;
  const normalized = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s;
  const n = Number(normalized.replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) ? n : null;
}

export function str(v: FormDataEntryValue | null) {
  const s = String(v ?? "").trim();
  return s.length ? s : null;
}
