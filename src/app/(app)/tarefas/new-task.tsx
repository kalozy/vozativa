"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createTaskAction } from "@/actions/tasks";
import { LeadPicker, dayAt, quickDays } from "@/components/call-dialogs";
import { FormError, SubmitButton } from "@/components/client-ui";
import { Field } from "@/components/ui";
import { TASK_TYPES } from "@/lib/constants";
import type { LeadOption } from "@/lib/types";

export function NewTaskForm({ leads }: { leads: LeadOption[] }) {
  const [state, action] = useActionState(createTaskAction, undefined);
  const [due, setDue] = useState(dayAt(1));
  const [k, setK] = useState(0);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) {
      setK((x) => x + 1);
      setDue(dayAt(1));
    }
  }, [state]);

  return (
    <form key={k} ref={ref} action={action} className="space-y-3">
      <Field label="O que fazer *">
        <input name="title" required className="field" placeholder="Ex.: Enviar proposta para a Thalita" />
      </Field>
      <Field label="Lead (opcional)">
        <LeadPicker leads={leads} />
      </Field>
      <Field label="Tipo">
        <select name="type" defaultValue="FOLLOW_UP" className="field">
          {TASK_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Quando">
        <input type="datetime-local" name="dueAt" value={due} onChange={(e) => setDue(e.target.value)} className="field" />
      </Field>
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
      <SubmitButton className="w-full">Criar tarefa</SubmitButton>
      {state?.ok && <p className="text-center text-xs font-semibold text-emerald-700">Tarefa criada ✓</p>}
    </form>
  );
}
