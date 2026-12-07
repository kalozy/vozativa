"use server";

import { str } from "@/lib/format";
import { insertLead } from "@/lib/leads";
import { SOURCES } from "@/lib/constants";
import { revalidatePath } from "next/cache";
import type { ActionState } from "./types";

/** Formulário público de aplicação (/aplicacao) — não exige login. */
export async function submitApplicationAction(_: ActionState, fd: FormData): Promise<ActionState> {
  if (str(fd.get("website"))) return { ok: true }; // honeypot anti-spam

  const name = str(fd.get("name"));
  const phone = str(fd.get("phone"));
  const email = str(fd.get("email"));
  if (!name || name.length < 2) return { error: "Conte seu nome, por favor." };
  if (!phone && !email) return { error: "Deixe um WhatsApp ou e-mail para retornarmos." };

  const interest = str(fd.get("interest"));
  const origin = str(fd.get("origem"))?.toUpperCase();
  const source = SOURCES.some((s) => s.value === origin) ? origin : "FORMULARIO";
  const message = str(fd.get("message"));

  await insertLead(
    {
      name: name.slice(0, 120),
      phone: phone?.slice(0, 40),
      email: email?.slice(0, 160),
      instagram: str(fd.get("instagram"))?.slice(0, 80),
      expertise: str(fd.get("expertise"))?.slice(0, 160),
      experience: str(fd.get("experience")),
      source,
      temperature: "MORNO",
      notes: message ? `Mensagem da aplicação: ${message.slice(0, 2000)}` : null,
      pipelineSlug: interest === "formacao" ? "formacao" : "projetos",
      utmSource: str(fd.get("utm_source")),
      utmMedium: str(fd.get("utm_medium")),
      utmCampaign: str(fd.get("utm_campaign")),
    },
    null,
    "form",
  );
  revalidatePath("/", "layout");
  return { ok: true };
}
