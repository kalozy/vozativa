"use client";

import { ArrowDown, ArrowUp, Check, Copy, Plus, Trash2, Zap } from "lucide-react";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import {
  addStageAction,
  changePasswordAction,
  createUserAction,
  deleteGoalAction,
  deleteStageAction,
  moveStageAction,
  saveGoalAction,
  toggleUserAction,
  updateStageAction,
} from "@/actions/settings";
import { FormError, SubmitButton } from "@/components/client-ui";
import { Field, buttonClass, cn } from "@/components/ui";
import { AUTOMATIONS, STAGE_COLORS } from "@/lib/constants";
import type { StageLite } from "@/lib/types";

/* ---------- Etapas ---------- */

export function StageEditor({ pipelineId, stages, counts }: { pipelineId: string; stages: StageLite[]; counts: Record<string, number> }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();

  return (
    <div className={cn("border-t border-line-2", pending && "opacity-70")}>
      <ul className="divide-y divide-line-2">
        {stages.map((s, i) =>
          editing === s.id ? (
            <li key={s.id} className="bg-paper px-5 py-4">
              <StageForm stage={s} onDone={() => setEditing(null)} />
            </li>
          ) : (
            <li key={s.id} className="group flex items-center gap-3 px-5 py-2.5">
              <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
              <button onClick={() => setEditing(s.id)} className="min-w-0 flex-1 text-left">
                <p className="truncate text-sm font-semibold text-ink hover:text-gold-700">{s.name}</p>
                <p className="flex items-center gap-1 text-[11px] text-subtle">
                  {counts[s.id] ?? 0} lead(s)
                  {s.type === "WON" && " · etapa de ganho"}
                  {s.type === "LOST" && " · etapa de perda"}
                  {s.automation && (
                    <span className="inline-flex items-center gap-0.5 font-semibold text-gold-700">
                      · <Zap className="size-3" />
                      {AUTOMATIONS.find((a) => a.value === s.automation)?.label.toLowerCase()}
                    </span>
                  )}
                </p>
              </button>
              <div className="flex items-center gap-0.5 opacity-60 transition group-hover:opacity-100">
                <button disabled={i === 0} onClick={() => start(() => moveStageAction(s.id, -1))} className="rounded p-1.5 text-muted hover:bg-line-2 disabled:opacity-30" aria-label="Subir">
                  <ArrowUp className="size-3.5" />
                </button>
                <button
                  disabled={i === stages.length - 1}
                  onClick={() => start(() => moveStageAction(s.id, 1))}
                  className="rounded p-1.5 text-muted hover:bg-line-2 disabled:opacity-30"
                  aria-label="Descer"
                >
                  <ArrowDown className="size-3.5" />
                </button>
                {s.type === "OPEN" && (
                  <button
                    onClick={() =>
                      start(async () => {
                        const r = await deleteStageAction(s.id);
                        setError(r?.error);
                      })
                    }
                    className="rounded p-1.5 text-muted hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Remover"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                )}
              </div>
            </li>
          ),
        )}
      </ul>
      <div className="flex items-center justify-between gap-3 border-t border-line-2 px-5 py-3">
        <button onClick={() => start(() => addStageAction(pipelineId))} className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-700 hover:underline">
          <Plus className="size-3.5" />
          Adicionar etapa
        </button>
        {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
      </div>
    </div>
  );
}

function StageForm({ stage, onDone }: { stage: StageLite; onDone: () => void }) {
  const [state, action] = useActionState(updateStageAction, undefined);
  const [color, setColor] = useState(stage.color);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={stage.id} />
      <input type="hidden" name="color" value={color} />
      <Field label="Nome da etapa">
        <input name="name" defaultValue={stage.name} className="field" autoFocus />
      </Field>
      <div>
        <span className="label">Cor</span>
        <div className="flex flex-wrap gap-1.5">
          {STAGE_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              className={cn("flex size-7 items-center justify-center rounded-full ring-2 ring-offset-2 transition", color === c ? "ring-ink" : "ring-transparent")}
              style={{ backgroundColor: c }}
              aria-label={c}
            >
              {color === c && <Check className="size-3.5 text-white" />}
            </button>
          ))}
        </div>
      </div>
      {stage.type === "OPEN" && (
        <Field label="Automação" hint="O lead entra sozinho nesta etapa quando o evento acontece (só avança, nunca volta).">
          <select name="automation" defaultValue={stage.automation ?? ""} className="field">
            {AUTOMATIONS.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </select>
        </Field>
      )}
      <FormError error={state?.error} />
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onDone} className={buttonClass("ghost", "sm")}>
          Cancelar
        </button>
        <SubmitButton size="sm">Salvar</SubmitButton>
      </div>
    </form>
  );
}

/* ---------- Metas ---------- */

type GoalRow = {
  id: string;
  title: string;
  metric: string;
  target: number;
  pipelineId: string | null;
  cohort: string | null;
  startDate: string;
  endDate: string;
};

export function GoalEditor({ goals, pipelines }: { goals: GoalRow[]; pipelines: { id: string; name: string }[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const fmt = (s: string) => s.split("-").reverse().join("/");
  return (
    <div className={cn("border-t border-line-2", pending && "opacity-70")}>
      <ul className="divide-y divide-line-2">
        {goals.map((g) =>
          editing === g.id ? (
            <li key={g.id} className="bg-paper px-5 py-4">
              <GoalForm goal={g} pipelines={pipelines} onDone={() => setEditing(null)} />
            </li>
          ) : (
            <li key={g.id} className="group flex items-center gap-3 px-5 py-3">
              <button onClick={() => setEditing(g.id)} className="min-w-0 flex-1 text-left">
                <p className="text-sm font-semibold text-ink hover:text-gold-700">{g.title}</p>
                <p className="text-[11px] text-muted">
                  Alvo {g.metric === "WON_VALUE" ? `R$ ${g.target.toLocaleString("pt-BR")}` : g.target} ·{" "}
                  {pipelines.find((p) => p.id === g.pipelineId)?.name ?? "Todos"}
                  {g.cohort ? ` · ${g.cohort}` : ""} · {fmt(g.startDate)} a {fmt(g.endDate)}
                </p>
              </button>
              <button onClick={() => start(() => deleteGoalAction(g.id))} className="rounded p-1.5 text-muted opacity-0 transition hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100" aria-label="Excluir meta">
                <Trash2 className="size-3.5" />
              </button>
            </li>
          ),
        )}
      </ul>
      {editing === "new" ? (
        <div className="border-t border-line-2 bg-paper px-5 py-4">
          <GoalForm pipelines={pipelines} onDone={() => setEditing(null)} />
        </div>
      ) : (
        <button onClick={() => setEditing("new")} className="flex w-full items-center gap-1.5 border-t border-line-2 px-5 py-3 text-xs font-semibold text-gold-700 hover:bg-paper">
          <Plus className="size-3.5" />
          Nova meta
        </button>
      )}
    </div>
  );
}

function GoalForm({ goal, pipelines, onDone }: { goal?: GoalRow; pipelines: { id: string; name: string }[]; onDone: () => void }) {
  const [state, action] = useActionState(saveGoalAction, undefined);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  return (
    <form action={action} className="grid grid-cols-1 gap-3 sm:grid-cols-6">
      {goal && <input type="hidden" name="id" value={goal.id} />}
      <Field label="Título" className="sm:col-span-3">
        <input name="title" defaultValue={goal?.title} required className="field" placeholder="Ex.: Projetos fechados no trimestre" />
      </Field>
      <Field label="Medir" className="sm:col-span-2">
        <select name="metric" defaultValue={goal?.metric ?? "WON_COUNT"} className="field">
          <option value="WON_COUNT">Quantidade de ganhos</option>
          <option value="WON_VALUE">Valor ganho (R$)</option>
        </select>
      </Field>
      <Field label="Alvo" className="sm:col-span-1">
        <input name="target" defaultValue={goal?.target} required inputMode="decimal" className="field" />
      </Field>
      <Field label="Pipeline" className="sm:col-span-2">
        <select name="pipelineId" defaultValue={goal?.pipelineId ?? ""} className="field">
          <option value="">Todos</option>
          {pipelines.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Turma (opcional)" className="sm:col-span-2">
        <input name="cohort" defaultValue={goal?.cohort ?? ""} className="field" placeholder="Turma 1" />
      </Field>
      <Field label="De" className="sm:col-span-1">
        <input type="date" name="startDate" defaultValue={goal?.startDate} required className="field px-2" />
      </Field>
      <Field label="Até" className="sm:col-span-1">
        <input type="date" name="endDate" defaultValue={goal?.endDate} required className="field px-2" />
      </Field>
      <div className="flex items-center justify-end gap-2 sm:col-span-6">
        <FormError error={state?.error} />
        <button type="button" onClick={onDone} className={buttonClass("ghost", "sm")}>
          Cancelar
        </button>
        <SubmitButton size="sm">Salvar meta</SubmitButton>
      </div>
    </form>
  );
}

/* ---------- Equipe e conta ---------- */

export function UserToggle({ id, active }: { id: string; active: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => start(() => toggleUserAction(id, !active))}
      className={cn("rounded-md px-2 py-1 text-[11px] font-semibold ring-1", active ? "text-muted ring-line hover:text-rose-600" : "bg-rose-50 text-rose-700 ring-rose-200")}
    >
      {active ? "Desativar" : "Reativar"}
    </button>
  );
}

export function AddUserForm() {
  const [state, action] = useActionState(createUserAction, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="grid grid-cols-1 gap-3 border-t border-line-2 bg-paper px-5 py-4 sm:grid-cols-2">
      <p className="text-xs font-bold text-ink sm:col-span-2">Adicionar pessoa</p>
      <input name="name" required placeholder="Nome" className="field" />
      <input name="email" type="email" required placeholder="E-mail" className="field" />
      <input name="password" type="password" minLength={8} required placeholder="Senha inicial (8+)" className="field" />
      <select name="role" defaultValue="MEMBER" className="field">
        <option value="MEMBER">Equipe</option>
        <option value="ADMIN">Administrador(a)</option>
      </select>
      <div className="flex items-center justify-end gap-3 sm:col-span-2">
        <FormError error={state?.error} />
        {state?.ok && <span className="text-xs font-semibold text-emerald-700">{state.message} ✓</span>}
        <SubmitButton size="sm">Criar acesso</SubmitButton>
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [state, action] = useActionState(changePasswordAction, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="grid grid-cols-1 gap-3 px-5 pb-5 sm:grid-cols-2">
      <input name="current" type="password" required placeholder="Senha atual" className="field" />
      <input name="next" type="password" minLength={8} required placeholder="Nova senha (8+)" className="field" />
      <div className="flex items-center justify-end gap-3 sm:col-span-2">
        <FormError error={state?.error} />
        {state?.ok && <span className="text-xs font-semibold text-emerald-700">{state.message} ✓</span>}
        <SubmitButton size="sm">Alterar senha</SubmitButton>
      </div>
    </form>
  );
}

export function CopyField({ value, multiline }: { value: string; multiline?: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="relative">
      {multiline ? (
        <pre className="scrollbar-thin overflow-x-auto rounded-lg bg-ink p-3 pr-12 text-[11px] leading-relaxed text-white/85">{value}</pre>
      ) : (
        <input readOnly value={value} className="field pr-12 font-medium" onFocus={(e) => e.target.select()} />
      )}
      <button
        type="button"
        onClick={async () => {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
        className={cn(
          "absolute right-1.5 top-1.5 rounded-md p-1.5 transition",
          multiline ? "text-white/60 hover:bg-white/10 hover:text-white" : "text-muted hover:bg-line-2 hover:text-ink",
        )}
        aria-label="Copiar"
      >
        {copied ? <Check className="size-4 text-emerald-500" /> : <Copy className="size-4" />}
      </button>
    </div>
  );
}
