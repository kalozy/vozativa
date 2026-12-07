"use client";

import { AlertCircle, ChevronLeft, ChevronRight, Video } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CallEditDialog, ScheduleCallDialog, type CallRow } from "@/components/call-dialogs";
import { Badge, Card, EmptyState, buttonClass, cn } from "@/components/ui";
import { CALL_STATUS, CALL_TYPES } from "@/lib/constants";
import {
  addDays,
  formatDateTime,
  formatShortDate,
  formatTime,
  formatWeekday,
  hourMinute,
  isSameDay,
  startOfDay,
  ymd,
} from "@/lib/time";
import type { LeadOption } from "@/lib/types";

/** Distribui calls sobrepostas lado a lado (lane = coluna, lanes = colunas no grupo). */
function layoutDay(items: CallRow[]) {
  const sorted = [...items].sort((a, b) => +new Date(a.scheduledAt) - +new Date(b.scheduledAt));
  const out = new Map<string, { lane: number; lanes: number }>();
  let cluster: { id: string; end: number; lane: number }[] = [];
  let clusterEnd = 0;
  const flush = () => {
    const lanes = Math.max(1, ...cluster.map((c) => c.lane + 1));
    cluster.forEach((c) => out.set(c.id, { lane: c.lane, lanes }));
    cluster = [];
  };
  for (const c of sorted) {
    const start = +new Date(c.scheduledAt);
    const end = start + Math.max(c.durationMin, 30) * 60_000;
    if (cluster.length && start >= clusterEnd) flush();
    const used = new Set(cluster.filter((x) => x.end > start).map((x) => x.lane));
    let lane = 0;
    while (used.has(lane)) lane++;
    cluster.push({ id: c.id, end, lane });
    clusterEnd = Math.max(clusterEnd, end);
  }
  flush();
  return out;
}

const START_H = 7;
const END_H = 22;
const HOUR_PX = 56;

export function WeekView({
  weekStart,
  calls,
  overdue,
  leads,
}: {
  weekStart: string;
  calls: CallRow[];
  overdue: CallRow[];
  leads: LeadOption[];
}) {
  const start = new Date(weekStart);
  const days = Array.from({ length: 7 }, (_, i) => startOfDay(addDays(start, i + 0.5)));
  const [slot, setSlot] = useState<string | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  const prev = ymd(addDays(start, -6.5));
  const next = ymd(addDays(start, 7.5));
  const hours = Array.from({ length: END_H - START_H }, (_, i) => START_H + i);
  const label = `${formatShortDate(days[0])} – ${formatShortDate(days[6])}`;
  const active = calls.filter((c) => c.status !== "CANCELADA");

  return (
    <div className="space-y-6">
      {overdue.length > 0 && (
        <Card className="border-amber-200 bg-amber-50/50">
          <div className="flex items-center gap-2 px-5 pt-4 text-sm font-bold text-amber-900">
            <AlertCircle className="size-4" />
            {overdue.length} call(s) já passaram e estão sem resultado
          </div>
          <p className="px-5 pt-0.5 text-xs text-amber-800/80">Marque como realizada, não compareceu ou cancelada — isso move o lead de etapa.</p>
          <div className="flex flex-wrap gap-2 px-5 py-4">
            {overdue.map((c) => (
              <CallEditDialog
                key={c.id}
                call={c}
                trigger={(open) => (
                  <button onClick={open} className="rounded-lg bg-white px-3 py-2 text-left text-xs shadow-card ring-1 ring-amber-200 transition hover:ring-amber-400">
                    <span className="font-bold text-ink">{c.lead.name}</span>
                    <span className="text-muted"> · {formatDateTime(c.scheduledAt)}</span>
                  </button>
                )}
              />
            ))}
          </div>
        </Card>
      )}

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-line-2 px-5 py-3">
          <div className="flex items-center gap-1">
            <Link href={`/agenda?semana=${prev}`} className={buttonClass("ghost", "sm", "px-2")} aria-label="Semana anterior">
              <ChevronLeft className="size-4" />
            </Link>
            <Link href={`/agenda?semana=${next}`} className={buttonClass("ghost", "sm", "px-2")} aria-label="Próxima semana">
              <ChevronRight className="size-4" />
            </Link>
          </div>
          <p className="text-sm font-bold text-ink">{label}</p>
          <Link href="/agenda" className={buttonClass("secondary", "sm", "ml-1")}>
            Hoje
          </Link>
          <div className="ml-auto hidden flex-wrap gap-3 md:flex">
            {CALL_TYPES.slice(0, 4).map((t) => (
              <span key={t.value} className="flex items-center gap-1.5 text-[11px] text-muted">
                <span className="size-2 rounded-sm" style={{ backgroundColor: t.color }} />
                {t.label}
              </span>
            ))}
          </div>
        </div>

        {/* Grade semanal (desktop) */}
        <div className="scrollbar-thin hidden overflow-x-auto md:block">
          <div className="min-w-[860px]">
            <div className="grid grid-cols-[56px_repeat(7,1fr)] border-b border-line-2">
              <div />
              {days.map((d) => {
                const today = now && isSameDay(d, now);
                return (
                  <div key={d.toISOString()} className="border-l border-line-2 px-2 py-2.5 text-center">
                    <p className={cn("text-[11px] font-semibold uppercase tracking-wider", today ? "text-gold-700" : "text-subtle")}>{formatWeekday(d)}</p>
                    <p
                      className={cn(
                        "mx-auto mt-0.5 flex size-7 items-center justify-center rounded-full text-sm font-bold tabular",
                        today ? "bg-ink text-white" : "text-ink",
                      )}
                    >
                      {ymd(d).slice(8)}
                    </p>
                  </div>
                );
              })}
            </div>
            <div className="scrollbar-thin relative max-h-[68vh] overflow-y-auto">
              <div className="grid grid-cols-[56px_repeat(7,1fr)]" style={{ height: hours.length * HOUR_PX }}>
                <div className="relative">
                  {hours.map((h, i) => (
                    <span key={h} className="tabular absolute right-2 -translate-y-1/2 text-[10px] font-semibold text-subtle" style={{ top: i * HOUR_PX }}>
                      {i === 0 ? "" : `${String(h).padStart(2, "0")}:00`}
                    </span>
                  ))}
                </div>
                {days.map((d) => {
                  const dayCalls = active.filter((c) => isSameDay(c.scheduledAt, d));
                  const lanes = layoutDay(dayCalls);
                  const today = now && isSameDay(d, now);
                  const nowPos = now ? (hourMinute(now).h - START_H + hourMinute(now).m / 60) * HOUR_PX : -1;
                  return (
                    <div key={d.toISOString()} className={cn("relative border-l border-line-2", today && "bg-gold-50/40")}>
                      {hours.map((h, i) => (
                        <button
                          key={h}
                          onClick={() => setSlot(`${ymd(d)}T${String(h).padStart(2, "0")}:00`)}
                          className="absolute inset-x-0 border-t border-line-2/70 transition hover:bg-gold-50"
                          style={{ top: i * HOUR_PX, height: HOUR_PX }}
                          aria-label={`Agendar ${formatWeekday(d)} às ${h}h`}
                        />
                      ))}
                      {today && nowPos > 0 && nowPos < hours.length * HOUR_PX && (
                        <div className="pointer-events-none absolute inset-x-0 z-10 flex items-center" style={{ top: nowPos }}>
                          <span className="-ml-1 size-2 rounded-full bg-rose-500" />
                          <span className="h-px flex-1 bg-rose-500" />
                        </div>
                      )}
                      {dayCalls.map((c) => {
                        const { h, m } = hourMinute(c.scheduledAt);
                        const top = Math.max(0, (h - START_H + m / 60) * HOUR_PX);
                        const height = Math.max(26, (c.durationMin / 60) * HOUR_PX - 3);
                        const type = CALL_TYPES.find((t) => t.value === c.type);
                        const doneLike = c.status !== "AGENDADA";
                        const pos = lanes.get(c.id) ?? { lane: 0, lanes: 1 };
                        const w = 100 / pos.lanes;
                        return (
                          <CallEditDialog
                            key={c.id}
                            call={c}
                            trigger={(open) => (
                              <button
                                onClick={open}
                                className={cn(
                                  "absolute z-[5] overflow-hidden rounded-lg border-l-[3px] px-2 py-1 text-left shadow-card transition hover:z-20 hover:shadow-pop",
                                  doneLike && "opacity-60",
                                )}
                                style={{
                                  top: top + 1,
                                  height,
                                  left: `calc(${pos.lane * w}% + 3px)`,
                                  width: `calc(${w}% - 6px)`,
                                  backgroundColor: `color-mix(in srgb, ${type?.color} 13%, white)`,
                                  borderColor: type?.color,
                                }}
                              >
                                <p className="truncate text-[11px] font-bold text-ink">{c.lead.name}</p>
                                <p className="truncate text-[10px] text-muted">
                                  {formatTime(c.scheduledAt)} · {type?.label}
                                  {c.status === "REALIZADA" ? " ✓" : c.status === "NO_SHOW" ? " · faltou" : ""}
                                </p>
                              </button>
                            )}
                          />
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Lista (celular) */}
        <div className="md:hidden">
          {active.length === 0 ? (
            <EmptyState title="Nenhuma call nesta semana" text="Toque em “Agendar call” para marcar." />
          ) : (
            days.map((d) => {
              const dayCalls = active.filter((c) => isSameDay(c.scheduledAt, d));
              if (!dayCalls.length) return null;
              return (
                <div key={d.toISOString()} className="border-b border-line-2 last:border-0">
                  <p className="bg-paper px-5 py-2 text-[11px] font-bold uppercase tracking-wider text-muted">
                    {formatWeekday(d)} · {formatShortDate(d)}
                  </p>
                  {dayCalls.map((c) => {
                    const type = CALL_TYPES.find((t) => t.value === c.type);
                    const status = CALL_STATUS.find((s) => s.value === c.status);
                    return (
                      <CallEditDialog
                        key={c.id}
                        call={c}
                        trigger={(open) => (
                          <button onClick={open} className="flex w-full items-center gap-3 px-5 py-3 text-left">
                            <p className="tabular w-11 text-sm font-bold">{formatTime(c.scheduledAt)}</p>
                            <span className="h-8 w-1 rounded-full" style={{ backgroundColor: type?.color }} />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold">{c.lead.name}</p>
                              <p className="text-xs text-muted">{type?.label}</p>
                            </div>
                            {c.meetingUrl && c.status === "AGENDADA" ? <Video className="size-4 text-subtle" /> : status && <Badge className={status.chip}>{status.label}</Badge>}
                          </button>
                        )}
                      />
                    );
                  })}
                </div>
              );
            })
          )}
        </div>
      </Card>

      <ScheduleCallDialog
        leads={leads}
        variant="none"
        defaultDate={slot ?? undefined}
        open={!!slot}
        onOpenChange={(v) => !v && setSlot(null)}
      />
    </div>
  );
}
