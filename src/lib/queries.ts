import "server-only";
import { and, asc, count, eq, gte, ilike, lte, ne, sum } from "drizzle-orm";
import { cache } from "react";
import { calls, db, goals as goalsTable, leads, pipelines, stages, tasks, users } from "@/db";
import { endOfDay, startOfDay } from "./time";
import type { LeadOption, PipelineLite, UserLite } from "./types";

export const getPipelines = cache(async (): Promise<PipelineLite[]> => {
  const rows = await db.query.pipelines.findMany({
    orderBy: asc(pipelines.order),
    with: { stages: { orderBy: asc(stages.order) } },
  });
  return rows.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    stages: p.stages.map((s) => ({
      id: s.id,
      name: s.name,
      color: s.color,
      type: s.type,
      order: s.order,
      automation: s.automation,
    })),
  }));
});

export const getTeam = cache(async (): Promise<UserLite[]> => {
  return db.query.users.findMany({
    where: eq(users.active, true),
    columns: { id: true, name: true },
    orderBy: asc(users.name),
  });
});

/** Leads em aberto para seletores (agendar call, criar tarefa) */
export const getOpenLeadOptions = cache(async (): Promise<LeadOption[]> => {
  const rows = await db
    .select({ id: leads.id, name: leads.name, sub: stages.name })
    .from(leads)
    .innerJoin(stages, eq(leads.stageId, stages.id))
    .where(ne(stages.type, "LOST"))
    .orderBy(asc(leads.name));
  return rows;
});

export const getShellCounts = cache(async () => {
  const now = new Date();
  const [[t], [c]] = await Promise.all([
    db
      .select({ n: count() })
      .from(tasks)
      .where(and(eq(tasks.done, false), lte(tasks.dueAt, endOfDay(now)))),
    db
      .select({ n: count() })
      .from(calls)
      .where(
        and(
          eq(calls.status, "AGENDADA"),
          gte(calls.scheduledAt, startOfDay(now)),
          lte(calls.scheduledAt, endOfDay(now)),
        ),
      ),
  ]);
  return { tasksDue: t.n, callsToday: c.n };
});

/** Progresso das metas: leads ganhos no período (filtrando pipeline e turma). */
export async function getGoalsProgress() {
  const all = await db.query.goals.findMany({
    orderBy: asc(goalsTable.order),
    with: { pipeline: { columns: { name: true } } },
  });
  return Promise.all(
    all.map(async (g) => {
      const conds = [gte(leads.wonAt, g.startDate), lte(leads.wonAt, g.endDate)];
      if (g.pipelineId) conds.push(eq(leads.pipelineId, g.pipelineId));
      if (g.cohort) conds.push(ilike(leads.cohort, g.cohort.trim()));
      const [row] = await db
        .select({ n: count(), total: sum(leads.value) })
        .from(leads)
        .innerJoin(stages, eq(leads.stageId, stages.id))
        .where(and(eq(stages.type, "WON"), ...conds));
      const current = g.metric === "WON_VALUE" ? Number(row.total ?? 0) : row.n;
      return { ...g, current, pipelineName: g.pipeline?.name ?? null };
    }),
  );
}
