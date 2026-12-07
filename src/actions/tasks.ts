"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, tasks } from "@/db";
import { requireUser } from "@/lib/auth";
import { str } from "@/lib/format";
import { logActivity } from "@/lib/leads";
import { parseLocalInput } from "@/lib/time";
import type { ActionState } from "./types";

export async function createTaskAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const title = str(fd.get("title"));
  const dueAt = parseLocalInput(String(fd.get("dueAt") ?? ""));
  if (!title) return { error: "Descreva a tarefa." };
  if (!dueAt) return { error: "Informe a data." };
  await db.insert(tasks).values({
    title,
    dueAt,
    type: str(fd.get("type")) ?? "FOLLOW_UP",
    leadId: str(fd.get("leadId")),
    userId: user.id,
  });
  revalidatePath("/", "layout");
  return { ok: true, message: "Tarefa criada" };
}

export async function toggleTaskAction(id: string, done: boolean) {
  const user = await requireUser();
  const [task] = await db
    .update(tasks)
    .set({ done, doneAt: done ? new Date() : null })
    .where(eq(tasks.id, id))
    .returning();
  if (task?.leadId && done) {
    await logActivity(db, task.leadId, "TASK", `Tarefa concluída: ${task.title}`, user.id);
  }
  revalidatePath("/", "layout");
}

export async function deleteTaskAction(id: string) {
  await requireUser();
  await db.delete(tasks).where(eq(tasks.id, id));
  revalidatePath("/", "layout");
}
