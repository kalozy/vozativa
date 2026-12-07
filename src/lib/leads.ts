import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { activities, db, leads, pipelines, stages, type Tx } from "@/db";

type Exec = typeof db | Tx;

export type NewLeadInput = {
  name: string;
  email?: string | null;
  phone?: string | null;
  instagram?: string | null;
  expertise?: string | null;
  experience?: string | null;
  city?: string | null;
  source?: string | null;
  temperature?: string | null;
  value?: number | null;
  cohort?: string | null;
  notes?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  pipelineId?: string | null;
  pipelineSlug?: string | null;
  stageId?: string | null;
  ownerId?: string | null;
};

export async function logActivity(
  ex: Exec,
  leadId: string,
  type: string,
  content: string,
  userId?: string | null,
) {
  await ex.insert(activities).values({ leadId, type, content, userId: userId ?? null });
}

/** Cria o lead no pipeline/etapa certos e registra a entrada na linha do tempo. */
export async function insertLead(input: NewLeadInput, userId?: string | null, origin = "manual") {
  return db.transaction(async (tx) => {
    let pipelineId = input.pipelineId ?? null;
    if (!pipelineId && input.pipelineSlug) {
      const p = await tx.query.pipelines.findFirst({ where: eq(pipelines.slug, input.pipelineSlug) });
      pipelineId = p?.id ?? null;
    }
    if (!pipelineId) {
      const p = await tx.query.pipelines.findFirst({ orderBy: asc(pipelines.order) });
      if (!p) throw new Error("Nenhum pipeline configurado");
      pipelineId = p.id;
    }

    let stageId = input.stageId ?? null;
    if (stageId) {
      const s = await tx.query.stages.findFirst({
        where: and(eq(stages.id, stageId), eq(stages.pipelineId, pipelineId)),
      });
      if (!s) stageId = null;
    }
    if (!stageId) {
      const first = await tx.query.stages.findFirst({
        where: eq(stages.pipelineId, pipelineId),
        orderBy: asc(stages.order),
      });
      if (!first) throw new Error("Pipeline sem etapas");
      stageId = first.id;
    }

    const [lead] = await tx
      .insert(leads)
      .values({
        name: input.name.trim(),
        email: input.email?.trim().toLowerCase() || null,
        phone: input.phone || null,
        instagram: input.instagram || null,
        expertise: input.expertise || null,
        experience: input.experience || null,
        city: input.city || null,
        source: input.source || "PROSPECCAO",
        temperature: input.temperature || "MORNO",
        value: input.value ?? null,
        cohort: input.cohort || null,
        notes: input.notes || null,
        utmSource: input.utmSource || null,
        utmMedium: input.utmMedium || null,
        utmCampaign: input.utmCampaign || null,
        pipelineId,
        stageId,
        ownerId: input.ownerId || null,
      })
      .returning();

    const originLabel =
      origin === "form" ? "via formulário de aplicação" : origin === "api" ? "via integração (webhook)" : "manualmente";
    await logActivity(tx, lead.id, "CREATED", `Lead cadastrado ${originLabel}`, userId);
    return lead;
  });
}

/** Move o lead de etapa, cuidando de ganho/perda e registrando no histórico. */
export async function changeStage(
  ex: Exec,
  leadId: string,
  stageId: string,
  userId?: string | null,
  lostReason?: string | null,
) {
  const lead = await ex.query.leads.findFirst({
    where: eq(leads.id, leadId),
    with: { stage: true },
  });
  if (!lead) throw new Error("Lead não encontrado");
  if (lead.stageId === stageId) return lead;

  const target = await ex.query.stages.findFirst({ where: eq(stages.id, stageId) });
  if (!target) throw new Error("Etapa não encontrada");

  const now = new Date();
  await ex
    .update(leads)
    .set({
      stageId: target.id,
      pipelineId: target.pipelineId,
      stageChangedAt: now,
      wonAt: target.type === "WON" ? (lead.wonAt ?? now) : null,
      lostAt: target.type === "LOST" ? now : null,
      lostReason: target.type === "LOST" ? (lostReason ?? lead.lostReason) : null,
    })
    .where(eq(leads.id, leadId));

  const reason = target.type === "LOST" && lostReason ? ` — motivo: ${lostReason}` : "";
  await logActivity(ex, leadId, "STAGE", `Movido de “${lead.stage.name}” para “${target.name}”${reason}`, userId);
  return lead;
}

/**
 * Automação de etapas: ao registrar contato / agendar call / concluir call,
 * o lead avança sozinho para a etapa marcada — nunca volta para trás
 * e nunca mexe em lead já ganho ou perdido.
 */
export async function advanceByAutomation(
  ex: Exec,
  leadId: string,
  automation: "CONTACTED" | "CALL_SCHEDULED" | "CALL_DONE",
  userId?: string | null,
) {
  const lead = await ex.query.leads.findFirst({
    where: eq(leads.id, leadId),
    with: { stage: true },
  });
  if (!lead || lead.stage.type !== "OPEN") return;
  const target = await ex.query.stages.findFirst({
    where: and(eq(stages.pipelineId, lead.pipelineId), eq(stages.automation, automation)),
  });
  if (!target || target.order <= lead.stage.order) return;
  await changeStage(ex, leadId, target.id, userId);
}
