"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, leads, stages, tasks } from "@/db";
import { requireUser } from "@/lib/auth";
import { CONTACT_CHANNELS, CONTACT_RESULTS, labelOf } from "@/lib/constants";
import { parseMoney, str } from "@/lib/format";
import { advanceByAutomation, changeStage, insertLead, logActivity } from "@/lib/leads";
import { addDays, startOfDay } from "@/lib/time";
import type { ActionState } from "./types";

const refresh = () => revalidatePath("/", "layout");

function leadFields(fd: FormData) {
  return {
    name: str(fd.get("name")) ?? "",
    email: str(fd.get("email")),
    phone: str(fd.get("phone")),
    instagram: str(fd.get("instagram")),
    expertise: str(fd.get("expertise")),
    experience: str(fd.get("experience")),
    city: str(fd.get("city")),
    source: str(fd.get("source")) ?? "PROSPECCAO",
    temperature: str(fd.get("temperature")) ?? "MORNO",
    value: parseMoney(fd.get("value")),
    cohort: str(fd.get("cohort")),
    notes: str(fd.get("notes")),
    ownerId: str(fd.get("ownerId")),
  };
}

export async function createLeadAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const data = leadFields(fd);
  if (!data.name) return { error: "Informe o nome do lead." };
  const lead = await insertLead(
    {
      ...data,
      ownerId: data.ownerId ?? user.id,
      pipelineId: str(fd.get("pipelineId")),
      stageId: str(fd.get("stageId")),
    },
    user.id,
  );
  refresh();
  return { ok: true, id: lead.id, message: "Lead criado" };
}

export async function updateLeadAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const id = str(fd.get("id"));
  if (!id) return { error: "Lead inválido." };
  const data = leadFields(fd);
  if (!data.name) return { error: "O nome não pode ficar vazio." };

  await db.transaction(async (tx) => {
    await tx.update(leads).set(data).where(eq(leads.id, id));
    const stageId = str(fd.get("stageId"));
    if (stageId) await changeStage(tx, id, stageId, user.id, str(fd.get("lostReason")));
  });
  refresh();
  return { ok: true, message: "Alterações salvas" };
}

export async function deleteLeadAction(id: string) {
  await requireUser();
  await db.delete(leads).where(eq(leads.id, id));
  refresh();
  redirect("/leads");
}

export async function moveLeadAction(leadId: string, stageId: string, lostReason?: string) {
  const user = await requireUser();
  await db.transaction((tx) => changeStage(tx, leadId, stageId, user.id, lostReason ?? null));
  refresh();
}

export async function changePipelineAction(leadId: string, pipelineId: string) {
  const user = await requireUser();
  const first = await db.query.stages.findFirst({
    where: eq(stages.pipelineId, pipelineId),
    orderBy: (s, { asc }) => asc(s.order),
  });
  if (!first) return;
  await db.transaction((tx) => changeStage(tx, leadId, first.id, user.id));
  refresh();
}

const CONTACT_TYPES = ["WHATSAPP", "CALL", "DM", "EMAIL"];

async function registerTouch(leadId: string, userId: string) {
  const lead = await db.query.leads.findFirst({ where: eq(leads.id, leadId), columns: { touches: true } });
  await db
    .update(leads)
    .set({ touches: (lead?.touches ?? 0) + 1, lastContactAt: new Date() })
    .where(eq(leads.id, leadId));
  await advanceByAutomation(db, leadId, "CONTACTED", userId);
}

/** Registro livre na linha do tempo (nota, WhatsApp, ligação...) */
export async function logActivityAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const leadId = str(fd.get("leadId"));
  const type = str(fd.get("type")) ?? "NOTE";
  const content = str(fd.get("content"));
  if (!leadId || !content) return { error: "Escreva o que aconteceu." };

  await logActivity(db, leadId, type, content, user.id);
  if (CONTACT_TYPES.includes(type)) await registerTouch(leadId, user.id);
  refresh();
  return { ok: true };
}

/** Registro rápido da fila de prospecção, já agendando o próximo follow-up. */
export async function registerContactAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const leadId = str(fd.get("leadId"));
  const channel = str(fd.get("channel")) ?? "WHATSAPP";
  const result = str(fd.get("result")) ?? "SEM_RESPOSTA";
  const note = str(fd.get("note"));
  const followUpDays = Number(fd.get("followUpDays") ?? 0);
  if (!leadId) return { error: "Lead inválido." };

  const text = `${labelOf(CONTACT_CHANNELS, channel)} · ${labelOf(CONTACT_RESULTS, result)}${note ? ` — ${note}` : ""}`;
  await logActivity(db, leadId, channel, text, user.id);
  await registerTouch(leadId, user.id);

  if (result === "INTERESSADO") {
    await db.update(leads).set({ temperature: "QUENTE" }).where(eq(leads.id, leadId));
  }

  // fecha follow-ups pendentes deste lead e cria o próximo
  await db
    .update(tasks)
    .set({ done: true, doneAt: new Date() })
    .where(and(eq(tasks.leadId, leadId), eq(tasks.done, false), eq(tasks.type, "FOLLOW_UP")));

  if (followUpDays > 0) {
    const due = new Date(startOfDay(addDays(new Date(), followUpDays)).getTime() + 9 * 3600_000);
    await db.insert(tasks).values({
      leadId,
      userId: user.id,
      title: `Follow-up (${followUpDays === 1 ? "amanhã" : `${followUpDays} dias`} após ${labelOf(CONTACT_CHANNELS, channel)})`,
      type: "FOLLOW_UP",
      dueAt: due,
    });
  }
  refresh();
  return { ok: true, message: "Contato registrado" };
}
