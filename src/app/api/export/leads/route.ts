import { desc, eq } from "drizzle-orm";
import { db, leads, pipelines, stages, users } from "@/db";
import { getSession } from "@/lib/auth";
import { EXPERIENCE, SOURCES, TEMPERATURES, labelOf } from "@/lib/constants";
import { leadWhere } from "@/lib/lead-filters";
import { formatDate } from "@/lib/time";

export const dynamic = "force-dynamic";

const esc = (v: unknown) => {
  const s = v == null ? "" : String(v);
  return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export async function GET(req: Request) {
  if (!(await getSession())) return new Response("Não autorizado", { status: 401 });
  const params = Object.fromEntries(new URL(req.url).searchParams.entries());
  const rows = await db
    .select({
      lead: leads,
      pipeline: pipelines.name,
      stage: stages.name,
      owner: users.name,
    })
    .from(leads)
    .innerJoin(stages, eq(leads.stageId, stages.id))
    .innerJoin(pipelines, eq(leads.pipelineId, pipelines.id))
    .leftJoin(users, eq(leads.ownerId, users.id))
    .where(leadWhere(params))
    .orderBy(desc(leads.createdAt));

  const header = ["Nome", "WhatsApp", "E-mail", "Instagram", "Especialidade", "Momento", "Cidade", "Pipeline", "Etapa", "Origem", "Temperatura", "Valor", "Turma", "Responsável", "Contatos", "Último contato", "Criado em", "Observações"];
  const lines = rows.map(({ lead: l, pipeline, stage, owner }) =>
    [
      l.name, l.phone, l.email, l.instagram, l.expertise, labelOf(EXPERIENCE, l.experience), l.city, pipeline, stage,
      labelOf(SOURCES, l.source), labelOf(TEMPERATURES, l.temperature), l.value ?? "", l.cohort, owner, l.touches,
      l.lastContactAt ? formatDate(l.lastContactAt) : "", formatDate(l.createdAt), l.notes,
    ].map(esc).join(";"),
  );
  const csv = "﻿" + [header.join(";"), ...lines].join("\n");
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="leads-voz-ativa.csv"`,
    },
  });
}
