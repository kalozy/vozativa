"use client";

import { useActionState } from "react";
import { setupAction } from "@/actions/auth";
import { FormError, SubmitButton } from "@/components/client-ui";

export function SetupForm() {
  const [state, action] = useActionState(setupAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className="label">Seu nome</span>
        <input name="name" required className="field h-11" placeholder="Faby Steinscherer" />
      </label>
      <label className="block">
        <span className="label">E-mail de acesso</span>
        <input name="email" type="email" required className="field h-11" />
      </label>
      <label className="block">
        <span className="label">Senha (mín. 8 caracteres)</span>
        <input name="password" type="password" minLength={8} required className="field h-11" />
      </label>
      <FormError error={state?.error} />
      <SubmitButton className="h-11 w-full" pendingText="Preparando o painel…">
        Criar conta e entrar
      </SubmitButton>
    </form>
  );
}
