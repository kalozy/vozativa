import { and, asc, count, eq, gte, inArray } from "drizzle-orm";
import { MessageSquareText, PhoneOutgoing, UserPlus } from "lucide-react";
import { activities, calls, db, leads, stages, tasks } from "@/db";
import { addDays, endOfDay, startOfDay } from "@/lib/time";
import { Card, PageHeader } from "@/components/ui";
import { ProspectQueue, type QueueLead } from "./queue";

export const metadata = { title: "Prospecção" };

export default async function ProspectPage() {
  const now = new Date();
  const today0 = startOfDay(now);
  const todayEnd = endOfDay(now);

  const open = await db
    .select({
      id: leads.id,
      name: leads.name,
      expertise: leads.expertise,
      phone: leads.phone,
      instagram: leads.instagram,
      temperature: leads.temperature,
      touches: leads.touches,
      lastContactAt: leads.lastContactAt,
      createdAt: leads.createdAt,
      source: leads.source,
      stageName: stages.name,
      stageColor: stages.color,
    })
    .from(leads)
    .innerJoin(stages, eq(leads.stageId, stages.id))
    .where(eq(stages.type, "OPEN"));

  const ids = open.map((l) => l.id);
  const [pending, future, [contactsToday], [newToday], [callsBooked]] = await Promise.all([
    ids.length
      ? db
          .select({ leadId: tasks.leadId, title: tasks.title, dueAt: tasks.dueAt })
          .from(tasks)
          .where(and(eq(tasks.done, false), inArray(tasks.leadId, ids)))
          .orderBy(asc(tasks.dueAt))
      : Promise.resolve([]),
    ids.length
      ? db
          .select({ leadId: calls.leadId })
          .from(calls)
          .where(and(eq(calls.status, "AGENDADA"), gte(calls.scheduledAt, now), inArray(calls.leadId, ids)))
      : Promise.resolve([]),
    db
      .select({ n: count() })
      .from(activities)
      .where(and(inArray(activities.type, ["WHATSAPP", "CALL", "DM", "EMAIL"]), gte(activities.createdAt, today0))),
    db.select({ n: count() }).from(leads).where(gte(leads.createdAt, today0)),
    db.select({ n: count() }).from(calls).where(gte(calls.createdAt, today0)),
  ]);

  const nextTask = new Map<string, { title: string; dueAt: Date }>();
  for (const t of pending) if (t.leadId && !nextTask.has(t.leadId)) nextTask.set(t.leadId, t);
  const hasCall = new Set(future.map((c) => c.leadId));
  const staleLimit = addDays(now, -3);

  const toRow = (l: (typeof open)[number], reason: string): QueueLead => ({
    ...l,
    lastContactAt: l.lastContactAt?.toISOString() ?? null,
    createdAt: l.createdAt.toISOString(),
    task: nextTask.get(l.id) ? { title: nextTask.get(l.id)!.title, dueAt: nextTask.get(l.id)!.dueAt.toISOString() } : null,
    reason,
  });

  const followUps = open
    .filter((l) => {
      const t = nextTask.get(l.id);
      return t && t.dueAt <= todayEnd;
    })
    .sort((a, b) => nextTask.get(a.id)!.dueAt.getTime() - nextTask.get(b.id)!.dueAt.getTime())
    .map((l) => toRow(l, "followup"));

  const fresh = open
    .filter((l) => l.touches === 0 && !nextTask.has(l.id) && !hasCall.has(l.id))
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .map((l) => toRow(l, "novo"));

  const noNext = open
    .filter(
      (l) =>
        l.touches > 0 &&
        !nextTask.has(l.id) &&
        !hasCall.has(l.id) &&
        (!l.lastContactAt || l.lastContactAt < staleLimit),
    )
    .sort((a, b) => (a.lastContactAt?.getTime() ?? 0) - (b.lastContactAt?.getTime() ?? 0))
    .map((l) => toRow(l, "sem-passo"));

  const stats = [
    { label: "Contatos feitos hoje", value: contactsToday.n, icon: PhoneOutgoing },
    { label: "Calls agendadas hoje", value: callsBooked.n, icon: MessageSquareText },
    { label: "Leads novos hoje", value: newToday.n, icon: UserPlus },
  ];

  return (
    <>
      <PageHeader
        title="Prospecção"
        subtitle="Sua fila do dia: quem precisa de contato agora. Registre cada toque e já deixe o próximo follow-up marcado."
      />
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {stats.map((s) => (
          <Card key={s.label} className="flex items-center gap-4 px-5 py-4">
            <span className="flex size-10 items-center justify-center rounded-xl bg-ink text-gold-400">
              <s.icon className="size-[18px]" />
            </span>
            <div>
              <p className="tabular text-2xl font-bold leading-none text-ink">{s.value}</p>
              <p className="mt-1 text-xs text-muted">{s.label}</p>
            </div>
          </Card>
        ))}
      </div>
      <ProspectQueue followUps={followUps} fresh={fresh} noNext={noNext} />
    </>
  );
}
