import "server-only";
import { and, eq, ilike, or, type SQL } from "drizzle-orm";
import { leads, pipelines, stages } from "@/db";

export type LeadFilterParams = {
  q?: string;
  p?: string;
  etapa?: string;
  origem?: string;
  temp?: string;
  resp?: string;
  status?: string;
};

export function leadWhere(f: LeadFilterParams) {
  const conds: SQL[] = [];
  if (f.q) {
    const term = `%${f.q.trim()}%`;
    const digits = f.q.replace(/\D/g, "");
    const ors = [ilike(leads.name, term), ilike(leads.email, term), ilike(leads.instagram, term), ilike(leads.expertise, term)];
    if (digits.length >= 4) ors.push(ilike(leads.phone, `%${digits.slice(-8)}%`));
    conds.push(or(...ors)!);
  }
  if (f.p) conds.push(eq(pipelines.slug, f.p));
  if (f.etapa) conds.push(eq(leads.stageId, f.etapa));
  if (f.origem) conds.push(eq(leads.source, f.origem));
  if (f.temp) conds.push(eq(leads.temperature, f.temp));
  if (f.resp) conds.push(eq(leads.ownerId, f.resp));
  if (f.status === "aberto") conds.push(eq(stages.type, "OPEN"));
  if (f.status === "ganho") conds.push(eq(stages.type, "WON"));
  if (f.status === "perdido") conds.push(eq(stages.type, "LOST"));
  return conds.length ? and(...conds) : undefined;
}
