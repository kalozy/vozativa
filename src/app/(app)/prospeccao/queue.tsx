"use client";

import { AtSign, CheckCircle2, Clock3, MessageCircle, Sparkles, UserRoundX } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { registerContactAction } from "@/actions/leads";
import { FormError, Modal, SubmitButton } from "@/components/client-ui";
import { Avatar, Card, EmptyState, StageBadge, buttonClass, cn } from "@/components/ui";
import { CONTACT_CHANNELS, CONTACT_RESULTS, MESSAGE_TEMPLATES, SOURCES, TEMPERATURES, labelOf } from "@/lib/constants";
import { instagramHandle, whatsappLink } from "@/lib/format";
import { relativeDay, startOfDay } from "@/lib/time";

export type QueueLead = {
  id: string;
  name: string;
  expertise: string | null;
  phone: string | null;
  instagram: string | null;
  temperature: string;
  touches: number;
  lastContactAt: string | null;
  createdAt: string;
  source: string;
  stageName: string;
  stageColor: string;
  task: { title: string; dueAt: string } | null;
  reason: string;
};

const TABS = [
  { id: "followup", label: "Follow-ups de hoje", icon: Clock3, empty: "Nenhum follow-up vencendo. Bom sinal!" },
  { id: "novo", label: "Novos sem contato", icon: Sparkles, empty: "Todos os leads novos já receberam o primeiro contato." },
  { id: "sem-passo", label: "Sem próximo passo", icon: UserRoundX, empty: "Todo lead contatado tem um próximo passo marcado." },
] as const;

const FOLLOW_OPTIONS = [
  { days: 1, label: "Amanhã" },
  { days: 2, label: "2 dias" },
  { days: 3, label: "3 dias" },
  { days: 7, label: "1 semana" },
  { days: 0, label: "Sem follow-up" },
];

export function ProspectQueue({ followUps, fresh, noNext }: { followUps: QueueLead[]; fresh: QueueLead[]; noNext: QueueLead[] }) {
  const lists: Record<string, QueueLead[]> = { followup: followUps, novo: fresh, "sem-passo": noNext };
  const firstNonEmpty = TABS.find((t) => lists[t.id].length)?.id ?? "followup";
  const [tab, setTab] = useState<string>(firstNonEmpty);
  const [current, setCurrent] = useState<QueueLead | null>(null);
  const [done, setDone] = useState<Set<string>>(new Set());
  const list = lists[tab].filter((l) => !done.has(l.id));
  const meta = TABS.find((t) => t.id === tab)!;

  return (
    <>
      <div className="mb-4 flex gap-1 overflow-x-auto rounded-xl border border-line bg-white p-1 shadow-card sm:inline-flex">
        {TABS.map((t) => {
          const n = lists[t.id].filter((l) => !done.has(l.id)).length;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition",
                tab === t.id ? "bg-ink text-white" : "text-muted hover:text-ink",
              )}
            >
              <t.icon className={cn("size-3.5", tab === t.id && "text-gold-400")} />
              {t.label}
              <span className={cn("tabular rounded-full px-1.5 text-[10px]", tab === t.id ? "bg-white/15" : "bg-line-2")}>{n}</span>
            </button>
          );
        })}
      </div>

      <Card className="overflow-hidden">
        {list.length === 0 ? (
          <EmptyState icon={<CheckCircle2 className="size-5" />} title="Fila limpa" text={meta.empty} className="py-16" />
        ) : (
          <ul className="divide-y divide-line-2">
            {list.map((l) => {
              const temp = TEMPERATURES.find((t) => t.value === l.temperature);
              const overdue = l.task && new Date(l.task.dueAt) < startOfDay(new Date());
              const wa = whatsappLink(l.phone);
              const ig = instagramHandle(l.instagram);
              return (
                <li key={l.id} className="flex flex-col gap-3 px-5 py-4 transition hover:bg-paper md:flex-row md:items-center">
                  <Link href={`/leads/${l.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                    <Avatar name={l.name} />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 truncate text-sm font-bold text-ink">
                        {l.name}
                        {temp && <span className={cn("size-1.5 rounded-full", temp.dot)} />}
                      </p>
                      <p className="truncate text-xs text-muted">
                        {l.expertise || labelOf(SOURCES, l.source)}
                        {" · "}
                        {l.touches === 0 ? "nenhum contato ainda" : `${l.touches} contato(s), último ${relativeDay(l.lastContactAt!)}`}
                      </p>
                    </div>
                  </Link>
                  <div className="flex flex-wrap items-center gap-2 md:justify-end">
                    {l.task && (
                      <span className={cn("rounded-md px-2 py-1 text-[11px] font-semibold", overdue ? "bg-rose-50 text-rose-700" : "bg-gold-50 text-gold-700")}>
                        {l.task.title.length > 34 ? `${l.task.title.slice(0, 34)}…` : l.task.title} · {relativeDay(l.task.dueAt)}
                      </span>
                    )}
                    {l.reason !== "followup" && (
                      <span className="text-[11px] text-subtle">entrou {relativeDay(l.createdAt)}</span>
                    )}
                    <StageBadge name={l.stageName} color={l.stageColor} />
                    <div className="flex items-center gap-1.5">
                      {wa && (
                        <a href={wa} target="_blank" rel="noreferrer" className={buttonClass("secondary", "sm", "text-emerald-700")} title="Abrir WhatsApp">
                          <MessageCircle className="size-3.5" />
                        </a>
                      )}
                      {ig && (
                        <a href={`https://instagram.com/${ig}`} target="_blank" rel="noreferrer" className={buttonClass("secondary", "sm")} title="Abrir Instagram">
                          <AtSign className="size-3.5" />
                        </a>
                      )}
                      <button onClick={() => setCurrent(l)} className={buttonClass("primary", "sm")}>
                        Registrar contato
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {current && (
        <ContactDialog
          lead={current}
          onClose={() => setCurrent(null)}
          onDone={(id) => {
            setDone((prev) => new Set(prev).add(id));
            setCurrent(null);
          }}
        />
      )}
    </>
  );
}

function ContactDialog({ lead, onClose, onDone }: { lead: QueueLead; onClose: () => void; onDone: (id: string) => void }) {
  const [state, action] = useActionState(registerContactAction, undefined);
  const [channel, setChannel] = useState(lead.phone ? "WHATSAPP" : lead.instagram ? "DM" : "CALL");
  const [result, setResult] = useState("SEM_RESPOSTA");
  const [days, setDays] = useState(2);
  const firstName = lead.name.split(" ")[0];

  useEffect(() => {
    if (state?.ok) onDone(lead.id);
  }, [state, lead.id, onDone]);

  return (
    <Modal open onClose={onClose} title={`Contato com ${lead.name}`} subtitle="Conta como um toque e já deixa o próximo follow-up agendado.">
      {lead.phone && (
        <div className="mb-4 rounded-xl bg-paper p-3 ring-1 ring-line-2">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-subtle">Abrir WhatsApp com mensagem</p>
          <div className="flex flex-wrap gap-1.5">
            {MESSAGE_TEMPLATES.map((t) => (
              <a
                key={t.id}
                href={whatsappLink(lead.phone, t.text.replaceAll("{nome}", firstName)) ?? "#"}
                target="_blank"
                rel="noreferrer"
                className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 transition hover:bg-emerald-50"
              >
                {t.label}
              </a>
            ))}
          </div>
        </div>
      )}
      <form action={action} className="space-y-4">
        <input type="hidden" name="leadId" value={lead.id} />
        <input type="hidden" name="channel" value={channel} />
        <input type="hidden" name="result" value={result} />
        <input type="hidden" name="followUpDays" value={days} />
        <Segment label="Canal" options={CONTACT_CHANNELS} value={channel} onChange={setChannel} />
        <Segment label="Resultado" options={CONTACT_RESULTS} value={result} onChange={setResult} />
        <label className="block">
          <span className="label">Anotação (opcional)</span>
          <textarea name="note" rows={2} className="field" placeholder="Ex.: pediu para chamar depois do dia 15" />
        </label>
        <div>
          <span className="label">Próximo follow-up</span>
          <div className="flex flex-wrap gap-1.5">
            {FOLLOW_OPTIONS.map((o) => (
              <button
                key={o.days}
                type="button"
                onClick={() => setDays(o.days)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs font-semibold ring-1 transition",
                  days === o.days ? "bg-ink text-white ring-ink" : "bg-white text-muted ring-line hover:text-ink",
                )}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
        <FormError error={state?.error} />
        <div className="flex justify-end gap-2 border-t border-line-2 pt-4">
          <button type="button" onClick={onClose} className={buttonClass("ghost")}>
            Cancelar
          </button>
          <SubmitButton>Registrar</SubmitButton>
        </div>
      </form>
    </Modal>
  );
}

function Segment({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <span className="label">{label}</span>
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-line-2 p-1 sm:grid-cols-4">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={cn(
              "rounded-md px-2 py-1.5 text-xs font-semibold transition",
              value === o.value ? "bg-white text-ink shadow-card" : "text-muted hover:text-ink",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
