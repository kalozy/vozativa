"use client";

import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { changePipelineAction, deleteLeadAction, logActivityAction, moveLeadAction, updateLeadAction } from "@/actions/leads";
import { createTaskAction } from "@/actions/tasks";
import { dayAt, quickDays } from "@/components/call-dialogs";
import { FormError, Modal, SubmitButton } from "@/components/client-ui";
import { LeadFields, type LeadDefaults } from "@/components/lead-fields";
import { buttonClass, cn } from "@/components/ui";
import { LOG_TYPES, TASK_TYPES } from "@/lib/constants";
import type { PipelineLite, StageLite, UserLite } from "@/lib/types";

/* ---------- Etapas (stepper clicável) ---------- */

export function StageStepper({ leadId, stages, currentId }: { leadId: string; stages: StageLite[]; currentId: string }) {
  const [current, setCurrent] = useState(currentId);
  const [pending, start] = useTransition();
  const [lostOpen, setLostOpen] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const rail = useRef<HTMLDivElement>(null);
  useEffect(() => setCurrent(currentId), [currentId]);
  useEffect(() => {
    // no celular, rola a régua até a etapa atual
    const el = rail.current?.querySelector<HTMLElement>("[data-active=true]");
    if (rail.current && el) rail.current.scrollLeft = el.offsetLeft - rail.current.clientWidth / 2 + el.clientWidth / 2;
  }, [current]);

  const open = stages.filter((s) => s.type === "OPEN");
  const won = stages.find((s) => s.type === "WON");
  const lost = stages.find((s) => s.type === "LOST");
  const cur = stages.find((s) => s.id === current);
  const curIndex = open.findIndex((s) => s.id === current);
  const isWon = cur?.type === "WON";
  const isLost = cur?.type === "LOST";

  const go = (id: string, r?: string) => {
    setCurrent(id);
    start(() => moveLeadAction(leadId, id, r));
  };

  return (
    <div className={cn("transition", pending && "opacity-70")}>
      <div ref={rail} className="scrollbar-thin -mx-1 flex gap-1 overflow-x-auto px-1 pb-1 pt-0.5">
        {open.map((s, i) => {
          const reached = isWon || (!isLost && i <= curIndex);
          const active = s.id === current;
          return (
            <button
              key={s.id}
              data-active={active}
              onClick={() => go(s.id)}
              title={s.name}
              className={cn(
                "group relative h-9 min-w-[112px] flex-1 rounded-md px-2 text-left text-[11px] font-semibold transition sm:min-w-0",
                reached ? "text-white" : "bg-line-2 text-muted hover:bg-line hover:text-ink",
                active && "ring-2 ring-offset-1 ring-offset-white",
              )}
              style={reached ? { backgroundColor: active ? s.color : `${s.color}cc`, ...(active ? { ["--tw-ring-color" as string]: s.color } : {}) } : undefined}
            >
              <span className="block truncate">{s.name}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {won && (
          <button
            onClick={() => go(won.id)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ring-1 transition",
              isWon ? "bg-emerald-600 text-white ring-emerald-600" : "bg-white text-emerald-700 ring-emerald-200 hover:bg-emerald-50",
            )}
          >
            <Check className="size-3.5" />
            {won.name}
          </button>
        )}
        {lost && (
          <button
            onClick={() => (isLost ? null : (setReason(""), setLostOpen(lost.id)))}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-semibold ring-1 transition",
              isLost ? "bg-rose-600 text-white ring-rose-600" : "bg-white text-rose-700 ring-rose-200 hover:bg-rose-50",
            )}
          >
            {isLost ? "Perdido" : "Marcar como perdido"}
          </button>
        )}
      </div>
      <Modal open={!!lostOpen} onClose={() => setLostOpen(null)} title="Marcar como perdido" width="max-w-md">
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} className="field" placeholder="Motivo (sem orçamento, timing, escolheu outra solução…)" autoFocus />
        <div className="mt-4 flex justify-end gap-2">
          <button className={buttonClass("ghost")} onClick={() => setLostOpen(null)}>
            Cancelar
          </button>
          <button
            className={buttonClass("danger")}
            onClick={() => {
              if (lostOpen) go(lostOpen, reason.trim() || undefined);
              setLostOpen(null);
            }}
          >
            Confirmar
          </button>
        </div>
      </Modal>
    </div>
  );
}

export function PipelineSwitch({ leadId, pipelines, currentId }: { leadId: string; pipelines: PipelineLite[]; currentId: string }) {
  const [pending, start] = useTransition();
  return (
    <select
      value={currentId}
      disabled={pending}
      onChange={(e) => {
        const id = e.target.value;
        if (confirm("Mover este lead para outro pipeline? Ele entra na primeira etapa.")) start(() => changePipelineAction(leadId, id));
      }}
      className="field h-8 w-auto py-1 text-xs font-semibold"
    >
      {pipelines.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </select>
  );
}

/* ---------- Registrar atividade ---------- */

export function ActivityComposer({ leadId }: { leadId: string }) {
  const [type, setType] = useState("NOTE");
  const [state, action] = useActionState(logActivityAction, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="rounded-xl border border-line bg-white p-1 shadow-card focus-within:border-gold-300 focus-within:ring-4 focus-within:ring-gold-50">
      <input type="hidden" name="leadId" value={leadId} />
      <input type="hidden" name="type" value={type} />
      <div className="flex flex-wrap gap-1 p-1.5">
        {LOG_TYPES.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setType(t.value)}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-semibold transition",
              type === t.value ? "bg-ink text-white" : "text-muted hover:bg-line-2 hover:text-ink",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      <textarea
        name="content"
        rows={2}
        required
        placeholder={type === "NOTE" ? "Escreva uma nota sobre o lead…" : "O que foi conversado? (conta como um contato feito)"}
        className="block w-full resize-none border-0 bg-transparent px-3 py-1 text-sm outline-none placeholder:text-subtle"
      />
      <div className="flex items-center justify-between gap-2 px-2 pb-1.5">
        <FormError error={state?.error} />
        <SubmitButton size="sm" className="ml-auto" pendingText="Salvando…">
          Registrar
        </SubmitButton>
      </div>
    </form>
  );
}

/* ---------- Nova tarefa ---------- */

export function AddTask({ leadId }: { leadId: string }) {
  const [open, setOpen] = useState(false);
  const [due, setDue] = useState(dayAt(1));
  const [state, action] = useActionState(createTaskAction, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) {
      ref.current?.reset();
      setOpen(false);
      setDue(dayAt(1));
    }
  }, [state]);

  if (!open)
    return (
      <button onClick={() => setOpen(true)} className="flex w-full items-center gap-2 px-5 py-3 text-xs font-semibold text-gold-700 transition hover:bg-paper">
        <Plus className="size-3.5" />
        Adicionar tarefa / follow-up
      </button>
    );

  return (
    <form ref={ref} action={action} className="space-y-2.5 border-t border-line-2 bg-paper px-5 py-4">
      <input type="hidden" name="leadId" value={leadId} />
      <input name="title" required autoFocus className="field" placeholder="Ex.: Enviar proposta, cobrar retorno…" />
      <div className="flex gap-2">
        <select name="type" defaultValue="FOLLOW_UP" className="field w-[42%]">
          {TASK_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        <input type="datetime-local" name="dueAt" value={due} onChange={(e) => setDue(e.target.value)} className="field" />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {quickDays.map((q) => (
          <button
            key={q.label}
            type="button"
            onClick={() => setDue(dayAt(q.days, q.days === 0 ? 18 : 9))}
            className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-muted ring-1 ring-line transition hover:text-ink"
          >
            {q.label}
          </button>
        ))}
      </div>
      <FormError error={state?.error} />
      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => setOpen(false)} className={buttonClass("ghost", "sm")}>
          Cancelar
        </button>
        <SubmitButton size="sm">Criar tarefa</SubmitButton>
      </div>
    </form>
  );
}

/* ---------- Editar / excluir ---------- */

export function EditLead({
  leadId,
  defaults,
  pipelines,
  team,
}: {
  leadId: string;
  defaults: LeadDefaults;
  pipelines: PipelineLite[];
  team: UserLite[];
}) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(updateLeadAction, undefined);
  useEffect(() => {
    if (state?.ok) setOpen(false);
  }, [state]);

  return (
    <>
      <button onClick={() => setOpen(true)} className={buttonClass("ghost", "sm")}>
        <Pencil className="size-3.5" />
        Editar
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Editar lead" width="max-w-2xl">
        <form action={action} className="space-y-4">
          <input type="hidden" name="id" value={leadId} />
          <LeadFields pipelines={pipelines} team={team} defaults={defaults} showStage={false} compact />
          <FormError error={state?.error} />
          <div className="flex justify-end gap-2 border-t border-line-2 pt-4">
            <button type="button" onClick={() => setOpen(false)} className={buttonClass("ghost")}>
              Cancelar
            </button>
            <SubmitButton>Salvar alterações</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}

export function DeleteLead({ leadId, name }: { leadId: string; name: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => {
        if (confirm(`Excluir ${name}? Histórico, tarefas e calls também serão apagados.`)) start(() => deleteLeadAction(leadId));
      }}
      className="inline-flex items-center gap-1.5 text-xs font-semibold text-subtle transition hover:text-rose-600"
    >
      <Trash2 className="size-3.5" />
      Excluir lead
    </button>
  );
}
