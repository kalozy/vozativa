import { and, asc, desc, eq, gte } from "drizzle-orm";
import { ListChecks } from "lucide-react";
import Link from "next/link";
import { db, tasks } from "@/db";
import { getOpenLeadOptions } from "@/lib/queries";
import { addDays, endOfDay, startOfDay } from "@/lib/time";
import { TaskItem } from "@/components/task-item";
import { Card, EmptyState, PageHeader, cn } from "@/components/ui";
import { NewTaskForm } from "./new-task";

export const metadata = { title: "Tarefas" };

export default async function TasksPage({ searchParams }: { searchParams: Promise<{ ver?: string }> }) {
  const { ver } = await searchParams;
  const showDone = ver === "concluidas";
  const now = new Date();

  const [list, leadOptions] = await Promise.all([
    showDone
      ? db.query.tasks.findMany({
          where: and(eq(tasks.done, true), gte(tasks.doneAt, addDays(now, -30))),
          orderBy: desc(tasks.doneAt),
          with: { lead: { columns: { id: true, name: true } } },
        })
      : db.query.tasks.findMany({
          where: eq(tasks.done, false),
          orderBy: asc(tasks.dueAt),
          with: { lead: { columns: { id: true, name: true } } },
        }),
    getOpenLeadOptions(),
  ]);

  const today0 = startOfDay(now);
  const todayEnd = endOfDay(now);
  const weekEnd = endOfDay(addDays(now, 7));
  const groups = showDone
    ? [{ title: "Concluídas nos últimos 30 dias", items: list, tone: "" }]
    : [
        { title: "Atrasadas", items: list.filter((t) => t.dueAt < today0), tone: "text-rose-600" },
        { title: "Hoje", items: list.filter((t) => t.dueAt >= today0 && t.dueAt <= todayEnd), tone: "text-gold-700" },
        { title: "Próximos 7 dias", items: list.filter((t) => t.dueAt > todayEnd && t.dueAt <= weekEnd), tone: "" },
        { title: "Mais adiante", items: list.filter((t) => t.dueAt > weekEnd), tone: "" },
      ];

  return (
    <>
      <PageHeader title="Tarefas" subtitle="Follow-ups, propostas a enviar e tudo que não pode cair no esquecimento.">
        <div className="flex rounded-lg border border-line bg-white p-1 shadow-card">
          {[
            { href: "/tarefas", label: "Pendentes", on: !showDone },
            { href: "/tarefas?ver=concluidas", label: "Concluídas", on: showDone },
          ].map((t) => (
            <Link key={t.href} href={t.href} className={cn("rounded-md px-3 py-1.5 text-xs font-semibold", t.on ? "bg-ink text-white" : "text-muted hover:text-ink")}>
              {t.label}
            </Link>
          ))}
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {list.length === 0 && (
            <Card>
              <EmptyState icon={<ListChecks className="size-5" />} title={showDone ? "Nada concluído recentemente" : "Nenhuma tarefa pendente"} className="py-16" />
            </Card>
          )}
          {groups
            .filter((g) => g.items.length)
            .map((g) => (
              <Card key={g.title} className="overflow-hidden">
                <div className="flex items-center justify-between border-b border-line-2 px-5 py-3">
                  <h3 className={cn("text-sm font-bold text-ink", g.tone)}>{g.title}</h3>
                  <span className="tabular text-xs font-semibold text-muted">{g.items.length}</span>
                </div>
                <div className="divide-y divide-line-2">
                  {g.items.map((t) => (
                    <TaskItem key={t.id} task={t} />
                  ))}
                </div>
              </Card>
            ))}
        </div>
        <div>
          <Card className="p-5 lg:sticky lg:top-24">
            <h3 className="text-sm font-bold text-ink">Nova tarefa</h3>
            <p className="mb-4 mt-0.5 text-xs text-muted">Vincule a um lead para aparecer na ficha dele.</p>
            <NewTaskForm leads={leadOptions} />
          </Card>
        </div>
      </div>
    </>
  );
}
