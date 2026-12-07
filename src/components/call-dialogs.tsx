"use client";

import { CalendarPlus, Video } from "lucide-react";
import { Badge } from "./ui";
import { useActionState, useEffect, useMemo, useState, type ReactNode } from "react";
import { deleteCallAction, scheduleCallAction, updateCallAction } from "@/actions/calls";
import { CALL_STATUS, CALL_TYPES } from "@/lib/constants";
import { addDays, formatDateTime, formatLongDate, startOfDay, toLocalInput } from "@/lib/time";
import type { LeadOption } from "@/lib/types";
import { FormError, Modal, SubmitButton } from "./client-ui";
import { Field, buttonClass, cn } from "./ui";

function defaultSlot() {
  // próximo horário redondo, no mínimo 1h à frente
  const d = new Date(Date.now() + 60 * 60_000);
  d.setMinutes(d.getMinutes() < 30 ? 30 : 60, 0, 0);
  return toLocalInput(d);
}

export function LeadPicker({ leads, name = "leadId" }: { leads: LeadOption[]; name?: string }) {
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<LeadOption | null>(null);
  const [open, setOpen] = useState(false);
  const results = useMemo(
    () => leads.filter((l) => l.name.toLowerCase().includes(q.toLowerCase())).slice(0, 8),
    [leads, q],
  );
  return (
    <div className="relative">
      <input type="hidden" name={name} value={selected?.id ?? ""} />
      <input
        value={selected ? selected.name : q}
        onChange={(e) => {
          setSelected(null);
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder="Buscar lead pelo nome…"
        className="field"
        autoComplete="off"
      />
      {open && !selected && (
        <div className="absolute inset-x-0 top-full z-10 mt-1 max-h-60 overflow-auto rounded-lg border border-line bg-white py-1 shadow-pop">
          {results.length === 0 && <p className="px-3 py-2 text-xs text-muted">Nenhum lead encontrado</p>}
          {results.map((l) => (
            <button
              key={l.id}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setSelected(l);
                setOpen(false);
              }}
              className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-paper"
            >
              <span className="truncate font-medium">{l.name}</span>
              {l.sub && <span className="shrink-0 text-[11px] text-subtle">{l.sub}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function ScheduleCallDialog({
  lead,
  leads,
  defaultDate,
  trigger,
  variant = "button",
  open: controlledOpen,
  onOpenChange,
}: {
  lead?: { id: string; name: string };
  leads?: LeadOption[];
  defaultDate?: string;
  trigger?: (open: () => void) => ReactNode;
  variant?: "button" | "link" | "none";
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [innerOpen, setInnerOpen] = useState(false);
  const open = controlledOpen ?? innerOpen;
  const setOpen = (v: boolean) => (onOpenChange ? onOpenChange(v) : setInnerOpen(v));
  const [k, setK] = useState(0);
  const [state, action] = useActionState(scheduleCallAction, undefined);

  useEffect(() => {
    if (state?.ok) {
      setOpen(false);
      setK((x) => x + 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <>
      {trigger ? (
        trigger(() => setOpen(true))
      ) : variant === "none" ? null : variant === "link" ? (
        <button onClick={() => setOpen(true)} className="text-xs font-semibold text-gold-700 hover:underline">
          Agendar
        </button>
      ) : (
        <button onClick={() => setOpen(true)} className={buttonClass("dark")}>
          <CalendarPlus className="size-4" />
          Agendar call
        </button>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="Agendar call" subtitle={lead ? `com ${lead.name}` : "Escolha o lead e o horário"}>
        <form key={`${k}-${defaultDate ?? ""}`} action={action} className="space-y-3.5">
          {lead ? <input type="hidden" name="leadId" value={lead.id} /> : <Field label="Lead *"><LeadPicker leads={leads ?? []} /></Field>}
          <Field label="Tipo de call">
            <select name="type" defaultValue="DIAGNOSTICO" className="field">
              {CALL_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-[1fr_7rem] gap-3">
            <Field label="Data e horário *">
              <input type="datetime-local" name="scheduledAt" required defaultValue={defaultDate ?? defaultSlot()} className="field" />
            </Field>
            <Field label="Duração">
              <select name="durationMin" defaultValue="45" className="field">
                {[15, 30, 45, 60, 90].map((m) => (
                  <option key={m} value={m}>
                    {m} min
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Link da reunião" hint="Google Meet, Zoom… aparece como botão na agenda.">
            <input name="meetingUrl" type="url" className="field" placeholder="https://meet.google.com/…" />
          </Field>
          <Field label="Pauta / observações">
            <textarea name="notes" rows={2} className="field" placeholder="Público, transformação, oferta, escopo do 1º lançamento…" />
          </Field>
          <FormError error={state?.error} />
          <div className="flex justify-end gap-2 border-t border-line-2 pt-4">
            <button type="button" onClick={() => setOpen(false)} className={buttonClass("ghost")}>
              Cancelar
            </button>
            <SubmitButton>Agendar</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}

export type CallRow = {
  id: string;
  type: string;
  status: string;
  scheduledAt: string | Date;
  durationMin: number;
  meetingUrl: string | null;
  outcome: string | null;
  lead: { id: string; name: string };
};

export function CallEditDialog({ call, trigger }: { call: CallRow; trigger: (open: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(updateCallAction, undefined);
  const [status, setStatus] = useState(call.status);
  const type = CALL_TYPES.find((t) => t.value === call.type);

  useEffect(() => {
    if (state?.ok) setOpen(false);
  }, [state]);

  return (
    <>
      {trigger(() => {
        setStatus(call.status);
        setOpen(true);
      })}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`${type?.label ?? "Call"} · ${call.lead.name}`}
        subtitle={<span className="first-letter:uppercase">{formatLongDate(call.scheduledAt)}, {formatDateTime(call.scheduledAt).split(", ")[1]} · {call.durationMin} min</span>}
      >
        <form action={action} className="space-y-4">
          <input type="hidden" name="id" value={call.id} />
          <input type="hidden" name="status" value={status} />
          {call.meetingUrl && (
            <a href={call.meetingUrl} target="_blank" rel="noreferrer" className={buttonClass("secondary", "md", "w-full")}>
              <Video className="size-4" />
              Entrar na reunião
            </a>
          )}
          <div>
            <span className="label">Como foi?</span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CALL_STATUS.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => setStatus(s.value)}
                  className={cn(
                    "rounded-lg px-2 py-2 text-xs font-semibold ring-1 transition",
                    status === s.value ? `${s.chip} ring-2` : "bg-white text-muted ring-line hover:text-ink",
                  )}
                >
                  {s.label}
                </button>
              ))}
            </div>
            {status === "REALIZADA" && call.status !== "REALIZADA" && (
              <p className="mt-2 text-[11px] text-muted">O lead avança sozinho para a etapa de “call realizada”, se ainda não passou dela.</p>
            )}
            {status === "NO_SHOW" && call.status !== "NO_SHOW" && (
              <p className="mt-2 text-[11px] text-muted">Vamos criar uma tarefa para amanhã: remarcar a call.</p>
            )}
          </div>
          <Field label="Resultado / anotações">
            <textarea name="outcome" rows={3} defaultValue={call.outcome ?? ""} className="field" placeholder="O que foi combinado, objeções, próximos passos…" />
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Remarcar para" hint="Deixe como está para manter o horário.">
              <input type="datetime-local" name="scheduledAt" defaultValue={toLocalInput(call.scheduledAt)} className="field" />
            </Field>
            <Field label="Link da reunião">
              <input name="meetingUrl" type="url" defaultValue={call.meetingUrl ?? ""} className="field" />
            </Field>
          </div>
          <FormError error={state?.error} />
          <div className="flex items-center justify-between gap-2 border-t border-line-2 pt-4">
            <button
              type="button"
              onClick={async () => {
                if (confirm("Excluir esta call?")) {
                  await deleteCallAction(call.id);
                  setOpen(false);
                }
              }}
              className="text-xs font-semibold text-rose-600 hover:underline"
            >
              Excluir
            </button>
            <div className="flex gap-2">
              <button type="button" onClick={() => setOpen(false)} className={buttonClass("ghost")}>
                Fechar
              </button>
              <SubmitButton>Salvar</SubmitButton>
            </div>
          </div>
        </form>
      </Modal>
    </>
  );
}

export const quickDays = [
  { label: "Hoje", days: 0 },
  { label: "Amanhã", days: 1 },
  { label: "+3 dias", days: 3 },
  { label: "+7 dias", days: 7 },
];

export function dayAt(days: number, hour = 9) {
  return toLocalInput(new Date(startOfDay(addDays(new Date(), days)).getTime() + hour * 3600_000));
}

/** Linha de call clicável (abre o diálogo de status) — usada na ficha do lead. */
export function CallListRow({ call }: { call: CallRow }) {
  const type = CALL_TYPES.find((t) => t.value === call.type);
  const status = CALL_STATUS.find((s) => s.value === call.status);
  const late = call.status === "AGENDADA" && new Date(call.scheduledAt).getTime() + call.durationMin * 60_000 < Date.now();
  return (
    <CallEditDialog
      call={call}
      trigger={(open) => (
        <button onClick={open} className="flex w-full items-center gap-3 px-5 py-2.5 text-left transition hover:bg-paper">
          <span className="h-8 w-1 shrink-0 rounded-full" style={{ backgroundColor: type?.color }} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-ink">{type?.label}</p>
            <p className="text-[11px] text-muted">{formatDateTime(call.scheduledAt)}</p>
          </div>
          {late ? (
            <Badge className="bg-amber-50 text-amber-700 ring-amber-200">Atualizar status</Badge>
          ) : (
            status && <Badge className={status.chip}>{status.label}</Badge>
          )}
          {call.meetingUrl && call.status === "AGENDADA" && <Video className="size-3.5 text-subtle" />}
        </button>
      )}
    />
  );
}
