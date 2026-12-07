import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { SOURCES } from "@/lib/constants";
import { insertLead } from "@/lib/leads";

/**
 * Webhook para receber leads de landing pages, Make, n8n, Zapier etc.
 *
 * POST /api/leads
 * Header: x-api-key: <LEADS_API_KEY>
 * Body JSON: { name, phone?, email?, instagram?, expertise?, source?, pipeline?: "projetos" | "formacao",
 *              notes?, value?, utm_source?, utm_medium?, utm_campaign? }
 */
export async function POST(req: Request) {
  const key = process.env.LEADS_API_KEY;
  if (!key) return NextResponse.json({ error: "Webhook desativado: defina LEADS_API_KEY" }, { status: 503 });
  const sent = req.headers.get("x-api-key") ?? new URL(req.url).searchParams.get("key");
  if (sent !== key) return NextResponse.json({ error: "Chave inválida" }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    const type = req.headers.get("content-type") ?? "";
    body = type.includes("application/json")
      ? await req.json()
      : Object.fromEntries((await req.formData()).entries());
  } catch {
    return NextResponse.json({ error: "Corpo inválido" }, { status: 400 });
  }

  const s = (k: string) => {
    const v = body[k];
    return typeof v === "string" && v.trim() ? v.trim() : null;
  };
  const name = s("name") ?? s("nome");
  if (!name) return NextResponse.json({ error: "Campo 'name' é obrigatório" }, { status: 422 });

  const sourceRaw = (s("source") ?? s("origem") ?? "").toUpperCase();
  const lead = await insertLead(
    {
      name,
      phone: s("phone") ?? s("whatsapp") ?? s("telefone"),
      email: s("email"),
      instagram: s("instagram"),
      expertise: s("expertise") ?? s("especialidade"),
      notes: s("notes") ?? s("mensagem"),
      value: typeof body.value === "number" ? body.value : null,
      source: SOURCES.some((x) => x.value === sourceRaw) ? sourceRaw : "FORMULARIO",
      pipelineSlug: s("pipeline") ?? "projetos",
      utmSource: s("utm_source"),
      utmMedium: s("utm_medium"),
      utmCampaign: s("utm_campaign"),
    },
    null,
    "api",
  );
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true, id: lead.id }, { status: 201 });
}
