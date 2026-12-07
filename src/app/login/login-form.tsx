"use client";

import { useActionState, useState } from "react";
import { loginAction } from "@/actions/auth";
import { FormError, SubmitButton } from "@/components/client-ui";

export function LoginForm() {
  const [state, action] = useActionState(loginAction, undefined);
  const [email, setEmail] = useState("");
  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className="label">E-mail</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="field h-11"
          placeholder="voce@vozativa.com.br"
        />
      </label>
      <label className="block">
        <span className="label">Senha</span>
        <input name="password" type="password" autoComplete="current-password" required className="field h-11" />
      </label>
      <FormError error={state?.error} />
      <SubmitButton className="h-11 w-full" pendingText="Entrando…">
        Entrar
      </SubmitButton>
    </form>
  );
}
