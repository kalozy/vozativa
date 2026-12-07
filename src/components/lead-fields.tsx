"use client";

import { useState } from "react";
import { EXPERIENCE, SOURCES, TEMPERATURES } from "@/lib/constants";
import type { PipelineLite, UserLite } from "@/lib/types";
import { Field, cn } from "./ui";

export type LeadDefaults = {
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  instagram?: string | null;
  expertise?: string | null;
  experience?: string | null;
  city?: string | null;
  source?: string | null;
  temperature?: string | null;
  value?: number | null;
  cohort?: string | null;
  notes?: string | null;
  ownerId?: string | null;
  pipelineId?: string | null;
  stageId?: string | null;
};

export function LeadFields({
  pipelines,
  team,
  defaults = {},
  showStage = true,
  compact = false,
}: {
  pipelines: PipelineLite[];
  team: UserLite[];
  defaults?: LeadDefaults;
  showStage?: boolean;
  compact?: boolean;
}) {
  const [pipelineId, setPipelineId] = useState(defaults.pipelineId ?? pipelines[0]?.id ?? "");
  const [temperature, setTemperature] = useState(defaults.temperature ?? "MORNO");
  const pipeline = pipelines.find((p) => p.id === pipelineId) ?? pipelines[0];
  const stageDefault =
    defaults.pipelineId === pipelineId && defaults.stageId ? defaults.stageId : pipeline?.stages[0]?.id;

  return (
    <div className="grid grid-cols-1 gap-x-4 gap-y-3.5 sm:grid-cols-2">
      <Field label="Nome *" className="sm:col-span-2">
        <input name="name" required defaultValue={defaults.name ?? ""} className="field" placeholder="Nome do expert" autoFocus={!compact} />
      </Field>
      <Field label="WhatsApp">
        <input name="phone" defaultValue={defaults.phone ?? ""} className="field" placeholder="(11) 99999-9999" inputMode="tel" />
      </Field>
      <Field label="Instagram">
        <input name="instagram" defaultValue={defaults.instagram ?? ""} className="field" placeholder="@perfil" />
      </Field>
      <Field label="E-mail">
        <input name="email" type="email" defaultValue={defaults.email ?? ""} className="field" />
      </Field>
      <Field label="Área / especialidade">
        <input name="expertise" defaultValue={defaults.expertise ?? ""} className="field" placeholder="Ex.: nutricionista, advogada…" />
      </Field>

      {showStage && (
        <>
          <Field label="Oferta (pipeline)">
            <select name="pipelineId" value={pipelineId} onChange={(e) => setPipelineId(e.target.value)} className="field">
              {pipelines.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Etapa">
            <select key={pipelineId} name="stageId" defaultValue={stageDefault} className="field">
              {pipeline?.stages.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
        </>
      )}

      <Field label="Origem">
        <select name="source" defaultValue={defaults.source ?? "PROSPECCAO"} className="field">
          {SOURCES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Momento do expert">
        <select name="experience" defaultValue={defaults.experience ?? ""} className="field">
          <option value="">—</option>
          {EXPERIENCE.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </Field>

      <div className="sm:col-span-2">
        <span className="label">Temperatura</span>
        <input type="hidden" name="temperature" value={temperature} />
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-line-2 p-1">
          {TEMPERATURES.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setTemperature(t.value)}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition",
                temperature === t.value ? "bg-white text-ink shadow-card" : "text-muted hover:text-ink",
              )}
            >
              <span className={cn("size-2 rounded-full", t.dot)} />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <Field label="Valor estimado (R$)">
        <input
          name="value"
          inputMode="decimal"
          defaultValue={defaults.value != null ? String(defaults.value).replace(".", ",") : ""}
          className="field"
          placeholder="12.000"
        />
      </Field>
      <Field label="Turma (formação)">
        <input name="cohort" defaultValue={defaults.cohort ?? ""} className="field" placeholder="Turma 1" list="cohorts" />
        <datalist id="cohorts">
          <option value="Turma 1" />
          <option value="Turma 2" />
          <option value="Turma 3" />
        </datalist>
      </Field>
      <Field label="Cidade">
        <input name="city" defaultValue={defaults.city ?? ""} className="field" />
      </Field>
      <Field label="Responsável">
        <select name="ownerId" defaultValue={defaults.ownerId ?? ""} className="field">
          <option value="">—</option>
          {team.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Observações" className="sm:col-span-2">
        <textarea
          name="notes"
          rows={compact ? 3 : 3}
          defaultValue={defaults.notes ?? ""}
          className="field resize-y"
          placeholder="Público, transformação, oferta, contexto do primeiro contato…"
        />
      </Field>
    </div>
  );
}
