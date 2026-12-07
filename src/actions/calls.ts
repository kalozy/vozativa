"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { calls, db, tasks } from "@/db";
import { requireUser } from "@/lib/auth";
import { CALL_TYPES, labelOf } from "@/lib/constants";
import { str } from "@/lib/format";
import { advanceByAutomation, logActivity } from "@/lib/leads";
import { addDays, formatDateTime, parseLocalInput, startOfDay } from "@/lib/time";
import type { ActionState } from "./types";

export async function scheduleCallAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const leadId = str(fd.get("leadId"));
  const scheduledAt = parseLocalInput(String(fd.get("scheduledAt") ?? ""));
  const type = str(fd.get("type")) ?? "DIAGNOSTICO";
  if (!leadId) return { error: "Escolha o lead." };
  if (!scheduledAt) return { error: "Informe data e horário." };

  await db.transaction(async (tx) => {
    await tx.insert(calls).values({
      leadId,
      type,
      scheduledAt,
      durationMin: Number(fd.get("durationMin") ?? 45) || 45,
      meetingUrl: str(fd.get("meetingUrl")),
      outcome: str(fd.get("notes")),
      userId: user.id,
    });
    await logActivity(
      tx,
      leadId,
      "MEETING",
      `Call de ${labelOf(CALL_TYPES, type).toLowerCase()} agendada para ${formatDateTime(scheduledAt)}`,
      user.id,
    );
    await advanceByAutomation(tx, leadId, "CALL_SCHEDULED", user.id);
  });
  revalidatePath("/", "layout");
  return { ok: true, message: "Call agendada" };
}

export async function updateCallAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const id = str(fd.get("id"));
  if (!id) return { error: "Call inválida." };
  const call = await db.query.calls.findFirst({ where: eq(calls.id, id) });
  if (!call) return { error: "Call não encontrada." };

  const status = str(fd.get("status")) ?? call.status;
  const outcome = str(fd.get("outcome"));
  const newDate = parseLocalInput(String(fd.get("scheduledAt") ?? ""));
  const rescheduled = newDate && newDate.getTime() !== call.scheduledAt.getTime();

  await db.transaction(async (tx) => {
    await tx
      .update(calls)
      .set({
        status: rescheduled && status !== "CANCELADA" ? "AGENDADA" : status,
        outcome,
        scheduledAt: newDate ?? call.scheduledAt,
        meetingUrl: str(fd.get("meetingUrl")) ?? call.meetingUrl,
      })
      .where(eq(calls.id, id));

    if (rescheduled) {
      await logActivity(tx, call.leadId, "MEETING", `Call remarcada para ${formatDateTime(newDate)}`, user.id);
    } else if (status !== call.status) {
      if (status === "REALIZADA") {
        await logActivity(tx, call.leadId, "MEETING", `Call realizada${outcome ? ` — ${outcome}` : ""}`, user.id);
        await advanceByAutomation(tx, call.leadId, "CALL_DONE", user.id);
      } else if (status === "NO_SHOW") {
        await logActivity(tx, call.leadId, "MEETING", "Lead não compareceu à call", user.id);
        await tx.insert(tasks).values({
          leadId: call.leadId,
          userId: user.id,
          title: "Remarcar call (não compareceu)",
          type: "WHATSAPP",
          dueAt: new Date(startOfDay(addDays(new Date(), 1)).getTime() + 9 * 3600_000),
        });
      } else if (status === "CANCELADA") {
        await logActivity(tx, call.leadId, "MEETING", "Call cancelada", user.id);
      }
    }
  });
  revalidatePath("/", "layout");
  return { ok: true, message: "Call atualizada" };
}

export async function deleteCallAction(id: string) {
  await requireUser();
  await db.delete(calls).where(eq(calls.id, id));
  revalidatePath("/", "layout");
}
