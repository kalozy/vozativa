import { and, asc, eq, gte, inArray, or } from "drizzle-orm";
import Link from "next/link";
import { calls, db, leads, stages, tasks } from "@/db";
import { getPipelines, getTeam } from "@/lib/queries";
import { addDays } from "@/lib/time";
import { PageHeader, cn } from "@/components/ui";
import { Kanban, type KanbanLead } from "./kanban";

export const metadata = { title: "Pipeline" };

export default async function PipelinePage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const { p } = await searchParams;
  const [pipelines, team] = await Promise.all([getPipelines(), getTeam()]);
  const pipeline = pipelines.find((x) => x.slug === p) ?? pipelines[0];
  if (!pipeline) return <p className="text-sm text-muted">Nenhum pipeline configurado.</p>;

  const now = new Date();
  const rows = await db
    .select({
      id: leads.id,
      name: leads.name,
      expertise: leads.expertise,
      temperature: leads.temperature,
      value: leads.value,
      stageId: leads.stageId,
      stageChangedAt: leads.stageChangedAt,
      touches: leads.touches,
      phone: leads.phone,
      ownerId: leads.ownerId,
      source: leads.source,
    })
    .from(leads)
    .innerJoin(stages, eq(leads.stageId, stages.id))
    .where(
      and(
        eq(leads.pipelineId, pipeline.id),
        or(
          eq(stages.type, "OPEN"),
          and(eq(stages.type, "WON"), gte(leads.wonAt, addDays(now, -90))),
          and(eq(stages.type, "LOST"), gte(leads.lostAt, addDays(now, -30))),
        ),
      ),
    )
    .orderBy(asc(leads.stageChangedAt));

  const ids = rows.map((r) => r.id);
  const [openTasks, nextCalls] = ids.length
    ? await Promise.all([
        db
          .select({ leadId: tasks.leadId, dueAt: tasks.dueAt, title: tasks.title })
          .from(tasks)
          .where(and(eq(tasks.done, false), inArray(tasks.leadId, ids)))
          .orderBy(asc(tasks.dueAt)),
        db
          .select({ leadId: calls.leadId, scheduledAt: calls.scheduledAt })
          .from(calls)
          .where(and(eq(calls.status, "AGENDADA"), gte(calls.scheduledAt, now), inArray(calls.leadId, ids)))
          .orderBy(asc(calls.scheduledAt)),
      ])
    : [[], []];

  const firstTask = new Map<string, { dueAt: Date; title: string }>();
  for (const t of openTasks) if (t.leadId && !firstTask.has(t.leadId)) firstTask.set(t.leadId, t);
  const firstCall = new Map<string, Date>();
  for (const c of nextCalls) if (!firstCall.has(c.leadId)) firstCall.set(c.leadId, c.scheduledAt);

  const data: KanbanLead[] = rows.map((r) => ({
    ...r,
    stageChangedAt: r.stageChangedAt.toISOString(),
    nextTask: firstTask.get(r.id) ? { dueAt: firstTask.get(r.id)!.dueAt.toISOString(), title: firstTask.get(r.id)!.title } : null,
    nextCall: firstCall.get(r.id)?.toISOString() ?? null,
  }));

  return (
    <>
      <PageHeader title="Pipeline" subtitle="Arraste os cards para mudar a etapa. Ganhos dos últimos 90 dias e perdidos dos últimos 30.">
        <div className="flex rounded-lg border border-line bg-white p-1 shadow-card">
          {pipelines.map((x) => (
            <Link
              key={x.id}
              href={`/pipeline?p=${x.slug}`}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-semibold transition",
                x.id === pipeline.id ? "bg-ink text-white" : "text-muted hover:text-ink",
              )}
            >
              {x.name}
            </Link>
          ))}
        </div>
      </PageHeader>
      <Kanban key={pipeline.id} pipeline={pipeline} pipelines={pipelines} team={team} initial={data} />
    </>
  );
}
