"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

/** Formulário GET que aplica os filtros assim que um campo muda. */
export function AutoForm({ children, action, className }: { children: ReactNode; action: string; className?: string }) {
  const router = useRouter();
  return (
    <form
      action={action}
      className={className}
      onChange={(e) => {
        const target = e.target as HTMLElement;
        if (target.tagName === "INPUT" && (target as HTMLInputElement).type === "search") return;
        const form = e.currentTarget;
        const params = new URLSearchParams();
        new FormData(form).forEach((v, k) => v && params.set(k, String(v)));
        router.push(`${action}?${params.toString()}`);
      }}
      onSubmit={(e) => {
        e.preventDefault();
        const params = new URLSearchParams();
        new FormData(e.currentTarget).forEach((v, k) => v && params.set(k, String(v)));
        router.push(`${action}?${params.toString()}`);
      }}
    >
      {children}
    </form>
  );
}
