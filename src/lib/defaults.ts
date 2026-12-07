import type { Tx } from "@/db";
import { goals, pipelines, stages } from "@/db/schema";

/** Etapas iniciais, pensadas a partir do processo comercial da Voz Ativa. */
export const DEFAULT_PIPELINES = [
  {
    name: "Projetos para Experts",
    slug: "projetos",
    stages: [
      { name: "Novo lead", color: "#8A8172" },
      { name: "Primeiro contato", color: "#3B82C4", automation: "CONTACTED" },
      { name: "Qualificado", color: "#0F9BA8" },
      { name: "Diagnóstico agendado", color: "#C9963F", automation: "CALL_SCHEDULED" },
      { name: "Diagnóstico realizado", color: "#D97745", automation: "CALL_DONE" },
      { name: "Proposta enviada", color: "#7C5CC4" },
      { name: "Negociação", color: "#C4508A" },
      { name: "Fechado · entrada recebida", color: "#2F9E6E", type: "WON" },
      { name: "Perdido", color: "#B4443C", type: "LOST" },
    ],
  },
  {
    name: "Formação Autoral",
    slug: "formacao",
    stages: [
      { name: "Novo lead", color: "#8A8172" },
      { name: "Inscrito na imersão", color: "#3B82C4" },
      { name: "Participou da imersão", color: "#0F9BA8" },
      { name: "Conversa agendada", color: "#C9963F", automation: "CALL_SCHEDULED" },
      { name: "Conversa realizada", color: "#D97745", automation: "CALL_DONE" },
      { name: "Matriculado na turma", color: "#2F9E6E", type: "WON" },
      { name: "Perdido", color: "#B4443C", type: "LOST" },
    ],
  },
] as const;

const d = (s: string) => new Date(s);

export async function bootstrapWorkspace(tx: Tx) {
  const created: Record<string, string> = {};
  for (const [i, p] of DEFAULT_PIPELINES.entries()) {
    const [row] = await tx
      .insert(pipelines)
      .values({ name: p.name, slug: p.slug, order: i })
      .returning({ id: pipelines.id });
    created[p.slug] = row.id;
    await tx.insert(stages).values(
      p.stages.map((s, order) => ({
        pipelineId: row.id,
        name: s.name,
        color: s.color,
        order,
        type: "type" in s ? s.type : "OPEN",
        automation: "automation" in s ? s.automation : null,
      })),
    );
  }

  // Metas do plano (pitch deck): ajuste em Configurações
  await tx.insert(goals).values([
    {
      title: "Projetos fechados com 1ª parcela",
      metric: "WON_COUNT",
      target: 8,
      pipelineId: created.projetos,
      startDate: d("2026-12-01T00:00:00-03:00"),
      endDate: d("2027-03-31T23:59:59-03:00"),
      order: 0,
    },
    {
      title: "Vagas vendidas · 1ª turma",
      metric: "WON_COUNT",
      target: 5,
      pipelineId: created.formacao,
      cohort: "Turma 1",
      startDate: d("2026-12-01T00:00:00-03:00"),
      endDate: d("2027-03-31T23:59:59-03:00"),
      order: 1,
    },
    {
      title: "Vagas vendidas · 2ª turma",
      metric: "WON_COUNT",
      target: 10,
      pipelineId: created.formacao,
      cohort: "Turma 2",
      startDate: d("2026-12-01T00:00:00-03:00"),
      endDate: d("2027-06-30T23:59:59-03:00"),
      order: 2,
    },
  ]);
  return created;
}
