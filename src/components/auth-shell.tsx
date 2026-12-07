import type { ReactNode } from "react";
import { Logo } from "./brand";

export function AuthShell({ children, title, subtitle }: { children: ReactNode; title: string; subtitle: string }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col">
        <div className="absolute -right-40 -top-40 size-[520px] rounded-full bg-gold-500/10 blur-3xl" />
        <Logo />
        <div className="relative mt-auto max-w-md">
          <span className="mb-6 block h-0.5 w-8 bg-gold-400" />
          <h2 className="text-4xl font-bold leading-[1.1] tracking-tight">
            Cada lead no lugar certo, <span className="text-gold-300">cada call no horário.</span>
          </h2>
          <p className="mt-5 text-sm leading-relaxed text-white/60">
            Captação, prospecção, agendamentos e fechamento dos projetos e da formação autoral — num painel só.
          </p>
        </div>
        <p className="relative mt-16 text-xs text-white/35">Voz Ativa Negócios Digitais</p>
      </aside>
      <main className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-10 lg:hidden">
            <Logo light={false} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <p className="mt-1.5 text-sm text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
