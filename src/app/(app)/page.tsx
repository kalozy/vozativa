import { and, asc, count, desc, eq, gte, isNull, lt, lte, or, sum } from "drizzle-orm";
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarClock,
  CalendarDays,
  CircleDollarSign,
  Flag,
  Hourglass,
  Trophy,
  UserPlus,
  Video,
} from "lucide-react";
import Link from "next/link";
import { calls, db, leads, stages, tasks } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { CALL_TYPES, SOURCES, labelOf } from "@/lib/constants";
import { compactMoney, money, pct } from "@/lib/format";
import { getGoalsProgress, getPipelines } from "@/lib/queries";
import { addDays, endOfDay, formatDate, formatLongDate, formatShortDate, formatTime, greeting, relativeDay, startOfDay, startOfMonth } from "@/lib/time";
import { TaskItem } from "@/components/task-item";
import { Avatar, Card, CardHeader, EmptyState, PageHeader, Progress, StageBadge, buttonClass, cn } from "@/components/ui";

export const metadata = { title: "Painel" };

export default async function DashboardPage() {
  const user = await getCurrentUser();
  const now = new Date();
  const d30 = addDays(startOfDay(now), -29);
  const d60 = addDays(d30, -30);
  const monthStart = startOfMonth(now);
  const weekAhead = endOfDay(addDays(now, 6));
  const stale = addDays(now, -7);

  const [
    pipelines,
    goals,
    [newLeads],
    [prevLeads],
    [nextCalls],
    [wonMonth],
    [openPipe],
    callStats,
    todayCalls,
    dueTasks,
    stageCounts,
    sourceCounts,
    staleLeads,
  ] = await Promise.all([
    getPipelines(),
    getGoalsProgress(),
    db.select({ n: count() }).from(leads).where(gte(leads.createdAt, d30)),
    db.select({ n: count() }).from(leads).where(and(gte(leads.createdAt, d60), lt(leads.createdAt, d30))),
    db
      .select({ n: count() })
      .from(calls)
      .where(and(eq(calls.status, "AGENDADA"), gte(calls.scheduledAt, now), lte(calls.scheduledAt, weekAhead))),
    db
      .select({ n: count(), total: sum(leads.value) })
      .from(leads)
      .innerJoin(stages, eq(leads.stageId, stages.id))
      .where(and(eq(stages.type, "WON"), gte(leads.wonAt, monthStart))),
    db
      .select({ n: count(), total: sum(leads.value) })
      .from(leads)
      .innerJoin(stages, eq(leads.stageId, stages.id))
      .where(eq(stages.type, "OPEN")),
    db
      .select({ status: calls.status, n: count() })
      .from(calls)
      .where(and(gte(calls.scheduledAt, d30), lte(calls.scheduledAt, now)))
      .groupBy(calls.status),
    db.query.calls.findMany({
      where: and(gte(calls.scheduledAt, startOfDay(now)), lte(calls.scheduledAt, endOfDay(now)), eq(calls.status, "AGENDADA")),
      orderBy: asc(calls.scheduledAt),
      with: { lead: { columns: { id: true, name: true, expertise: true } } },
    }),
    db.query.tasks.findMany({
      where: and(eq(tasks.done, false), lte(tasks.dueAt, endOfDay(now))),
      orderBy: asc(tasks.dueAt),
      limit: 8,
      with: { lead: { columns: { id: true, name: true } } },
    }),
    db.select({ stageId: leads.stageId, n: count() }).from(leads).groupBy(leads.stageId),
    db
      .select({ source: leads.source, n: count() })
      .from(leads)
      .where(gte(leads.createdAt, d30))
      .groupBy(leads.source)
      .orderBy(desc(count())),
    db
      .select({
        id: leads.id,
        name: leads.name,
        stageName: stages.name,
        stageColor: stages.color,
        stageChangedAt: leads.stageChangedAt,
        lastContactAt: leads.lastContactAt,
      })
      .from(leads)
      .innerJoin(stages, eq(leads.stageId, stages.id))
      .where(
        and(
          eq(stages.type, "OPEN"),
          lt(leads.stageChangedAt, stale),
          or(isNull(leads.lastContactAt), lt(leads.lastContactAt, stale)),
        ),
      )
      .orderBy(asc(leads.stageChangedAt))
      .limit(6),
  ]);

  const done30 = callStats.find((c) => c.status === "REALIZADA")?.n ?? 0;
  const noShow30 = callStats.find((c) => c.status === "NO_SHOW")?.n ?? 0;
  const showRate = pct(done30, done30 + noShow30);
  const delta = newLeads.n - prevLeads.n;
  const countByStage = new Map(stageCounts.map((s) => [s.stageId, s.n]));
  const maxSource = Math.max(1, ...sourceCounts.map((s) => s.n));
  const firstName = user?.name.split(" ")[0] ?? "";

  const kpis = [
    {
      label: "Leads novos",
      hint: "últimos 30 dias",
      value: newLeads.n,
      icon: UserPlus,
      foot: (
        <span className={cn("inline-flex items-center gap-0.5 font-semibold", delta >= 0 ? "text-emerald-600" : "text-rose-600")}>
          {delta >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
          {delta >= 0 ? "+" : ""}
          {delta} vs. 30 dias anteriores
        </span>
      ),
    },
    {
      label: "Calls agendadas",
      hint: "próximos 7 dias",
      value: nextCalls.n,
      icon: CalendarClock,
      foot: (
        <span>
          Comparecimento 30d: <b className="text-ink">{done30 + noShow30 ? `${showRate}%` : "—"}</b>
        </span>
      ),
    },
    {
      label: "Fechados no mês",
      hint: "ganhos com entrada",
      value: wonMonth.n,
      icon: Trophy,
      foot: (
        <span>
          <b className="text-ink">{money(Number(wonMonth.total ?? 0))}</b> contratados
        </span>
      ),
    },
    {
      label: "Pipeline em aberto",
      hint: `${openPipe.n} leads em negociação`,
      value: compactMoney(Number(openPipe.total ?? 0)),
      icon: CircleDollarSign,
      foot: <span>Soma dos valores estimados</span>,
    },
  ];

  return (
    <>
      <PageHeader
        title={`${greeting(now)}${firstName ? `, ${firstName}` : ""}`}
        subtitle={<span className="first-letter:uppercase">{formatLongDate(now)} · aqui está o que pede sua atenção hoje.</span>}
      >
        <Link href="/prospeccao" className={buttonClass("secondary")}>
          Abrir fila de prospecção
        </Link>
        <Link href="/agenda" className={buttonClass("dark")}>
          <CalendarDays className="size-4" />
          Agenda
        </Link>
      </PageHeader>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => (
          <Card key={k.label} className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-muted">{k.label}</p>
                <p className="text-[11px] text-subtle">{k.hint}</p>
              </div>
              <span className="flex size-8 items-center justify-center rounded-lg bg-gold-50 text-gold-600">
                <k.icon className="size-4" />
              </span>
            </div>
            <p className="tabular mt-3 text-[28px] font-bold leading-none tracking-tight text-ink">{k.value}</p>
            <p className="mt-3 text-xs text-muted">{k.foot}</p>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Coluna principal */}
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader
              title="Hoje"
              subtitle={`${todayCalls.length} call(s) e ${dueTasks.length} tarefa(s) para hoje ou atrasadas`}
              action={
                <Link href="/tarefas" className="text-xs font-semibold text-gold-700 hover:underline">
                  Ver tarefas
                </Link>
              }
            />
            <div className="grid grid-cols-1 border-t border-line-2 md:grid-cols-2 md:divide-x md:divide-line-2">
              <div className="py-2">
                <p className="px-5 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-subtle">Calls</p>
                {todayCalls.length === 0 ? (
                  <EmptyState icon={<Video className="size-5" />} title="Nenhuma call hoje" text="Agende diagnósticos pela agenda ou pela ficha do lead." />
                ) : (
                  todayCalls.map((c) => {
                    const t = CALL_TYPES.find((x) => x.value === c.type);
                    return (
                      <Link key={c.id} href={`/leads/${c.lead.id}`} className="flex items-center gap-3 px-5 py-2.5 transition hover:bg-paper">
                        <div className="w-12 shrink-0 text-right">
                          <p className="tabular text-sm font-bold text-ink">{formatTime(c.scheduledAt)}</p>
                          <p className="text-[10px] text-subtle">{c.durationMin} min</p>
                        </div>
                        <span className="h-9 w-1 shrink-0 rounded-full" style={{ backgroundColor: t?.color }} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-ink">{c.lead.name}</p>
                          <p className="truncate text-xs text-muted">
                            {t?.label}
                            {c.lead.expertise ? ` · ${c.lead.expertise}` : ""}
                          </p>
                        </div>
                      </Link>
                    );
                  })
                )}
              </div>
              <div className="border-t border-line-2 py-2 md:border-t-0">
                <p className="px-5 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-subtle">Tarefas</p>
                {dueTasks.length === 0 ? (
                  <EmptyState icon={<Flag className="size-5" />} title="Tudo em dia" text="Nenhum follow-up vencendo hoje." />
                ) : (
                  <div className="-mx-0">
                    {dueTasks.map((t) => (
                      <TaskItem key={t.id} task={t} />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {pipelines.map((p) => {
              const rows = p.stages.map((s) => ({ ...s, n: countByStage.get(s.id) ?? 0 }));
              const open = rows.filter((r) => r.type === "OPEN");
              const max = Math.max(1, ...rows.map((r) => r.n));
              const won = rows.find((r) => r.type === "WON")?.n ?? 0;
              const lost = rows.find((r) => r.type === "LOST")?.n ?? 0;
              return (
                <Card key={p.id}>
                  <CardHeader
                    title={`Funil · ${p.name}`}
                    subtitle={`${open.reduce((a, r) => a + r.n, 0)} em andamento · conversão ${won + lost ? `${pct(won, won + lost)}%` : "—"}`}
                    action={
                      <Link href={`/pipeline?p=${p.slug}`} className="text-xs font-semibold text-gold-700 hover:underline">
                        Abrir
                      </Link>
                    }
                  />
                  <div className="space-y-2.5 px-5 pb-5">
                    {rows.map((r) => (
                      <div key={r.id} className="grid grid-cols-[minmax(0,9.5rem)_1fr_2rem] items-center gap-3">
                        <p className="truncate text-xs text-muted" title={r.name}>
                          {r.name}
                        </p>
                        <div className="h-5 overflow-hidden rounded-md bg-line-2/70">
                          <div
                            className="h-full rounded-md transition-all"
                            style={{ width: `${(r.n / max) * 100}%`, minWidth: r.n ? 6 : 0, backgroundColor: r.color, opacity: r.type === "LOST" ? 0.55 : 0.9 }}
                          />
                        </div>
                        <p className="tabular text-right text-xs font-bold text-ink">{r.n}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Coluna lateral */}
        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Metas do plano"
              subtitle="Validação das duas ofertas"
              action={
                <Link href="/configuracoes#metas" className="text-xs font-semibold text-gold-700 hover:underline">
                  Editar
                </Link>
              }
            />
            <div className="space-y-5 px-5 pb-5">
              {goals.length === 0 && <p className="text-xs text-muted">Nenhuma meta cadastrada.</p>}
              {goals.map((g) => {
                const progress = pct(g.current, g.target);
                const finished = now > g.endDate;
                const isValue = g.metric === "WON_VALUE";
                return (
                  <div key={g.id}>
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="text-sm font-semibold text-ink">{g.title}</p>
                      <p className="tabular shrink-0 text-sm font-bold text-ink">
                        {isValue ? compactMoney(g.current) : g.current}
                        <span className="font-medium text-subtle"> / {isValue ? compactMoney(g.target) : g.target}</span>
                      </p>
                    </div>
                    <Progress value={progress} tone={progress >= 100 ? "green" : "gold"} className="mt-2" />
                    <p className="mt-1.5 text-[11px] text-muted">
                      {g.pipelineName ?? "Todos os pipelines"}
                      {g.cohort ? ` · ${g.cohort}` : ""} · {finished ? "encerrada em" : "até"} {formatDate(g.endDate)}
                    </p>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card>
            <CardHeader title="De onde vêm os leads" subtitle="Últimos 30 dias" />
            <div className="space-y-3 px-5 pb-5">
              {sourceCounts.length === 0 && <p className="text-xs text-muted">Sem leads novos no período.</p>}
              {sourceCounts.map((s) => (
                <div key={s.source}>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted">{labelOf(SOURCES, s.source)}</span>
                    <span className="tabular font-bold text-ink">
                      {s.n} <span className="font-medium text-subtle">· {pct(s.n, newLeads.n)}%</span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line-2">
                    <div className="h-full rounded-full bg-ink/80" style={{ width: `${(s.n / maxSource) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Leads parados" subtitle="Sem contato nem mudança de etapa há 7+ dias" />
            {staleLeads.length === 0 ? (
              <EmptyState icon={<Hourglass className="size-5" />} title="Nada parado" text="Todos os leads em andamento tiveram movimento recente." />
            ) : (
              <div className="pb-2">
                {staleLeads.map((l) => (
                  <Link key={l.id} href={`/leads/${l.id}`} className="flex items-center gap-3 px-5 py-2.5 transition hover:bg-paper">
                    <Avatar name={l.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{l.name}</p>
                      <p className="text-[11px] text-muted">
                        Último contato: {l.lastContactAt ? relativeDay(l.lastContactAt) : "nunca"}
                      </p>
                    </div>
                    <div className="hidden sm:block">
                      <StageBadge name={l.stageName} color={l.stageColor} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
      <p className="mt-8 text-center text-[11px] text-subtle">Atualizado {formatShortDate(now)}, {formatTime(now)}</p>
    </>
  );
}
