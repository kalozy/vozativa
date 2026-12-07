import { and, asc, eq, gte, lt, sql } from "drizzle-orm";
import { calls, db } from "@/db";
import { getOpenLeadOptions } from "@/lib/queries";
import { addDays, parseLocalInput, startOfDay, startOfWeek } from "@/lib/time";
import { PageHeader } from "@/components/ui";
import { ScheduleCallDialog } from "@/components/call-dialogs";
import { WeekView } from "./week-view";

export const metadata = { title: "Agenda" };

export default async function AgendaPage({ searchParams }: { searchParams: Promise<{ semana?: string }> }) {
  const { semana } = await searchParams;
  const anchor = (semana && parseLocalInput(semana)) || new Date();
  const weekStart = startOfWeek(anchor);
  const weekEnd = startOfDay(addDays(weekStart, 7.5));

  const [weekCalls, overdue, leadOptions] = await Promise.all([
    db.query.calls.findMany({
      where: and(gte(calls.scheduledAt, weekStart), lt(calls.scheduledAt, weekEnd)),
      orderBy: asc(calls.scheduledAt),
      with: { lead: { columns: { id: true, name: true } } },
    }),
    db.query.calls.findMany({
      // já terminou (início + duração) e ninguém marcou o resultado
      where: and(eq(calls.status, "AGENDADA"), sql`${calls.scheduledAt} + make_interval(mins => ${calls.durationMin}) < now()`),
      orderBy: asc(calls.scheduledAt),
      with: { lead: { columns: { id: true, name: true } } },
    }),
    getOpenLeadOptions(),
  ]);

  return (
    <>
      <PageHeader title="Agenda" subtitle="Calls de diagnóstico, propostas e follow-ups. Clique num horário vazio para agendar.">
        <ScheduleCallDialog leads={leadOptions} />
      </PageHeader>
      <WeekView weekStart={weekStart.toISOString()} calls={weekCalls} overdue={overdue} leads={leadOptions} />
    </>
  );
}
