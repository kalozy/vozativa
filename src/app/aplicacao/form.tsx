"use client";

import { CheckCircle2 } from "lucide-react";
import { useActionState, useState } from "react";
import { submitApplicationAction } from "@/actions/public";
import { FormError, SubmitButton } from "@/components/client-ui";
import { cn } from "@/components/ui";
import { EXPERIENCE } from "@/lib/constants";

const INTERESTS = [
  { value: "projetos", title: "Quero que vocês lancem comigo", text: "Uma equipe coordenando oferta, campanha, conteúdo, páginas e cronograma." },
  { value: "formacao", title: "Quero aprender a criar meu produto", text: "Formação com orientação prática para colocar o primeiro produto à venda." },
];

export function ApplicationForm({ hidden }: { hidden: Record<string, string> }) {
  const [state, action] = useActionState(submitApplicationAction, undefined);
  const [interest, setInterest] = useState("projetos");

  if (state?.ok)
    return (
      <div className="flex flex-col items-center py-16 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="size-7" />
        </span>
        <h2 className="mt-5 text-2xl font-bold tracking-tight">Aplicação recebida!</h2>
        <p className="mt-2 max-w-sm text-sm text-muted">Obrigada por compartilhar sua história. Vamos analisar e falar com você pelo WhatsApp em breve.</p>
      </div>
    );

  return (
    <form action={action} className="space-y-5">
      <div>
        <h2 className="text-xl font-bold tracking-tight">Conte um pouco sobre você</h2>
        <p className="mt-1 text-sm text-muted">Leva 1 minuto. Retornamos pelo WhatsApp.</p>
      </div>
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <input type="hidden" name="interest" value={interest} />

      <div className="grid gap-2.5 sm:grid-cols-2">
        {INTERESTS.map((i) => (
          <button
            key={i.value}
            type="button"
            onClick={() => setInterest(i.value)}
            className={cn(
              "rounded-xl border p-4 text-left transition",
              interest === i.value ? "border-ink bg-white shadow-card ring-1 ring-ink" : "border-line bg-white/50 hover:border-[#d8cfbf]",
            )}
          >
            <p className="text-sm font-bold">{i.title}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">{i.text}</p>
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className="label">Nome completo *</span>
          <input name="name" required className="field h-11" />
        </label>
        <label className="block">
          <span className="label">WhatsApp *</span>
          <input name="phone" required inputMode="tel" className="field h-11" placeholder="(11) 99999-9999" />
        </label>
        <label className="block">
          <span className="label">E-mail</span>
          <input name="email" type="email" className="field h-11" />
        </label>
        <label className="block">
          <span className="label">Instagram</span>
          <input name="instagram" className="field h-11" placeholder="@seuperfil" />
        </label>
        <label className="block">
          <span className="label">Sua área / especialidade</span>
          <input name="expertise" className="field h-11" placeholder="Ex.: psicóloga, nutricionista…" />
        </label>
        <label className="block sm:col-span-2">
          <span className="label">Em que momento você está?</span>
          <select name="experience" className="field h-11" defaultValue="">
            <option value="" disabled>
              Selecione
            </option>
            {EXPERIENCE.map((e) => (
              <option key={e.value} value={e.value}>
                {e.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block sm:col-span-2">
          <span className="label">O que você ensina e para quem?</span>
          <textarea name="message" rows={3} className="field" placeholder="Conte sobre seu conhecimento e quem você quer ajudar." />
        </label>
      </div>
      <FormError error={state?.error} />
      <SubmitButton className="h-12 w-full text-[15px]" pendingText="Enviando…">
        Enviar aplicação
      </SubmitButton>
      <p className="text-center text-[11px] text-subtle">Seus dados são usados apenas para retornarmos o contato.</p>
    </form>
  );
}
