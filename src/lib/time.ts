/**
 * Datas sempre no fuso de São Paulo, tanto no servidor (Vercel roda em UTC)
 * quanto no navegador — evita calls aparecendo 3h adiantadas.
 */
export const APP_TZ = "America/Sao_Paulo";
const LOCALE = "pt-BR";

type DateLike = Date | string | number;
const toDate = (d: DateLike) => (d instanceof Date ? d : new Date(d));

const cache = new Map<string, Intl.DateTimeFormat>();
function fmt(opts: Intl.DateTimeFormatOptions) {
  const key = JSON.stringify(opts);
  let f = cache.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(LOCALE, { timeZone: APP_TZ, ...opts });
    cache.set(key, f);
  }
  return f;
}

function parts(d: DateLike) {
  const p = fmt({
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    weekday: "short",
    hourCycle: "h23",
  }).formatToParts(toDate(d));
  const get = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: Number(get("hour")),
    minute: Number(get("minute")),
  };
}

/** Deslocamento do fuso naquele instante, ex.: "-03:00" */
export function tzOffset(d: DateLike = new Date()) {
  const name =
    new Intl.DateTimeFormat("en-US", { timeZone: APP_TZ, timeZoneName: "longOffset" })
      .formatToParts(toDate(d))
      .find((x) => x.type === "timeZoneName")?.value ?? "GMT-03:00";
  const m = name.match(/GMT([+-]\d{2}):?(\d{2})?/);
  return m ? `${m[1]}:${m[2] ?? "00"}` : "+00:00";
}

/** "2026-12-08" no fuso local */
export function ymd(d: DateLike = new Date()) {
  const p = parts(d);
  return `${p.year}-${p.month}-${p.day}`;
}

export function hourMinute(d: DateLike) {
  const p = parts(d);
  return { h: p.hour, m: p.minute };
}

export function startOfDay(d: DateLike = new Date()) {
  const day = ymd(d);
  return new Date(`${day}T00:00:00${tzOffset(new Date(`${day}T12:00:00Z`))}`);
}

export function addDays(d: DateLike, n: number) {
  return new Date(toDate(d).getTime() + n * 86_400_000);
}

export function endOfDay(d: DateLike = new Date()) {
  return new Date(startOfDay(addDays(startOfDay(d), 1)).getTime() - 1);
}

/** Segunda-feira da semana (00:00 local) */
export function startOfWeek(d: DateLike = new Date()) {
  const day = startOfDay(d);
  const weekday = new Date(`${ymd(day)}T12:00:00Z`).getUTCDay(); // 0 = domingo
  const diff = weekday === 0 ? -6 : 1 - weekday;
  return startOfDay(addDays(day, diff));
}

export function startOfMonth(d: DateLike = new Date()) {
  const p = parts(d);
  const first = `${p.year}-${p.month}-01`;
  return new Date(`${first}T00:00:00${tzOffset(new Date(`${first}T12:00:00Z`))}`);
}

/** Valor de <input type="datetime-local"> → Date (interpretado em São Paulo) */
export function parseLocalInput(value: string) {
  if (!value) return null;
  const base = value.length === 10 ? `${value}T09:00` : value.slice(0, 16);
  const date = new Date(`${base}:00${tzOffset(new Date(`${base}:00Z`))}`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Date → "2026-12-08T14:30" para preencher inputs */
export function toLocalInput(d: DateLike) {
  const p = parts(d);
  return `${p.year}-${p.month}-${p.day}T${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}`;
}

export const formatTime = (d: DateLike) =>
  fmt({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(toDate(d));

export const formatDate = (d: DateLike) =>
  fmt({ day: "2-digit", month: "2-digit", year: "numeric" }).format(toDate(d));

export const formatShortDate = (d: DateLike) =>
  fmt({ day: "2-digit", month: "short" }).format(toDate(d)).replace(".", "");

export const formatDateTime = (d: DateLike) =>
  `${formatShortDate(d)}, ${formatTime(d)}`;

export const formatWeekday = (d: DateLike) =>
  fmt({ weekday: "short" }).format(toDate(d)).replace(".", "");

export const formatLongDate = (d: DateLike) =>
  fmt({ weekday: "long", day: "numeric", month: "long" }).format(toDate(d));

export const formatMonthYear = (d: DateLike) =>
  fmt({ month: "long", year: "numeric" }).format(toDate(d));

export function isSameDay(a: DateLike, b: DateLike) {
  return ymd(a) === ymd(b);
}

/** "hoje, 14:00" · "amanhã, 09:30" · "ontem" · "há 3 dias" · "em 5 dias" */
export function relativeDay(d: DateLike, withTime = false, now: Date = new Date()) {
  const date = toDate(d);
  const diffDays = Math.round(
    (startOfDay(date).getTime() - startOfDay(now).getTime()) / 86_400_000,
  );
  const time = withTime ? `, ${formatTime(date)}` : "";
  if (diffDays === 0) return `hoje${time}`;
  if (diffDays === 1) return `amanhã${time}`;
  if (diffDays === -1) return `ontem${time}`;
  if (diffDays < 0 && diffDays > -31) return `há ${-diffDays} dias`;
  if (diffDays > 1 && diffDays < 15) return `em ${diffDays} dias${time}`;
  return withTime ? formatDateTime(date) : formatShortDate(date);
}

export function greeting(now: Date = new Date()) {
  const { h } = hourMinute(now);
  if (h < 12) return "Bom dia";
  if (h < 18) return "Boa tarde";
  return "Boa noite";
}
