"use server";

import bcrypt from "bcryptjs";
import { and, count, eq, gt, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, goals, leads, stages, users } from "@/db";
import { requireAdmin, requireUser } from "@/lib/auth";
import { parseMoney, str } from "@/lib/format";
import { endOfDay, parseLocalInput, startOfDay } from "@/lib/time";
import type { ActionState } from "./types";

const refresh = () => revalidatePath("/", "layout");

export async function createUserAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = str(fd.get("name"));
  const email = str(fd.get("email"))?.toLowerCase();
  const password = String(fd.get("password") ?? "");
  const role = str(fd.get("role")) === "ADMIN" ? "ADMIN" : "MEMBER";
  if (!name || !email) return { error: "Preencha nome e e-mail." };
  if (password.length < 8) return { error: "Senha com pelo menos 8 caracteres." };
  const exists = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (exists) return { error: "Já existe alguém com esse e-mail." };
  await db.insert(users).values({ name, email, role, password: await bcrypt.hash(password, 10) });
  refresh();
  return { ok: true, message: "Acesso criado" };
}

export async function toggleUserAction(id: string, active: boolean) {
  const me = await requireAdmin();
  if (me.id === id) return;
  await db.update(users).set({ active }).where(eq(users.id, id));
  refresh();
}

export async function changePasswordAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireUser();
  const current = String(fd.get("current") ?? "");
  const next = String(fd.get("next") ?? "");
  if (next.length < 8) return { error: "A nova senha precisa ter 8+ caracteres." };
  const user = await db.query.users.findFirst({ where: eq(users.id, me.id) });
  if (!user || !(await bcrypt.compare(current, user.password))) return { error: "Senha atual incorreta." };
  await db.update(users).set({ password: await bcrypt.hash(next, 10) }).where(eq(users.id, me.id));
  return { ok: true, message: "Senha alterada" };
}

export async function updateStageAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const id = str(fd.get("id"));
  const name = str(fd.get("name"));
  if (!id || !name) return { error: "Nome da etapa obrigatório." };
  const automation = str(fd.get("automation"));
  const stage = await db.query.stages.findFirst({ where: eq(stages.id, id) });
  if (!stage) return { error: "Etapa não encontrada." };
  await db.transaction(async (tx) => {
    if (automation) {
      // cada automação só pode existir em uma etapa por pipeline
      await tx
        .update(stages)
        .set({ automation: null })
        .where(and(eq(stages.pipelineId, stage.pipelineId), eq(stages.automation, automation)));
    }
    await tx
      .update(stages)
      .set({ name, color: str(fd.get("color")) ?? stage.color, automation })
      .where(eq(stages.id, id));
  });
  refresh();
  return { ok: true, message: "Etapa salva" };
}

export async function addStageAction(pipelineId: string) {
  await requireUser();
  // entra antes das etapas de ganho/perda
  const all = await db.query.stages.findMany({ where: eq(stages.pipelineId, pipelineId), orderBy: (s, { asc }) => asc(s.order) });
  const firstClosed = all.find((s) => s.type !== "OPEN");
  const order = firstClosed ? firstClosed.order : all.length;
  await db.transaction(async (tx) => {
    if (firstClosed) {
      await tx
        .update(stages)
        .set({ order: sql`${stages.order} + 1` })
        .where(and(eq(stages.pipelineId, pipelineId), gt(stages.order, order - 1)));
    }
    await tx.insert(stages).values({ pipelineId, name: "Nova etapa", order, color: "#8A8172" });
  });
  refresh();
}

export async function moveStageAction(id: string, dir: -1 | 1) {
  await requireUser();
  const stage = await db.query.stages.findFirst({ where: eq(stages.id, id) });
  if (!stage) return;
  const neighbor = await db.query.stages.findFirst({
    where: and(eq(stages.pipelineId, stage.pipelineId), eq(stages.order, stage.order + dir)),
  });
  if (!neighbor) return;
  await db.transaction(async (tx) => {
    await tx.update(stages).set({ order: neighbor.order }).where(eq(stages.id, stage.id));
    await tx.update(stages).set({ order: stage.order }).where(eq(stages.id, neighbor.id));
  });
  refresh();
}

export async function deleteStageAction(id: string): Promise<ActionState> {
  await requireUser();
  const stage = await db.query.stages.findFirst({ where: eq(stages.id, id) });
  if (!stage) return { error: "Etapa não encontrada." };
  if (stage.type !== "OPEN") return { error: "Etapas de ganho/perda não podem ser removidas." };
  const [{ total }] = await db.select({ total: count() }).from(leads).where(eq(leads.stageId, id));
  if (total > 0) return { error: `Mova os ${total} lead(s) desta etapa antes de removê-la.` };
  await db.transaction(async (tx) => {
    await tx.delete(stages).where(eq(stages.id, id));
    await tx
      .update(stages)
      .set({ order: sql`${stages.order} - 1` })
      .where(and(eq(stages.pipelineId, stage.pipelineId), gt(stages.order, stage.order)));
  });
  refresh();
  return { ok: true };
}

export async function saveGoalAction(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const id = str(fd.get("id"));
  const title = str(fd.get("title"));
  const target = parseMoney(fd.get("target"));
  const startDate = parseLocalInput(String(fd.get("startDate") ?? ""));
  const endDate = parseLocalInput(String(fd.get("endDate") ?? ""));
  if (!title || !target || !startDate || !endDate) return { error: "Preencha título, alvo e período." };
  const values = {
    title,
    target,
    metric: str(fd.get("metric")) === "WON_VALUE" ? "WON_VALUE" : "WON_COUNT",
    pipelineId: str(fd.get("pipelineId")),
    cohort: str(fd.get("cohort")),
    startDate: startOfDay(startDate),
    endDate: endOfDay(endDate),
  };
  if (id) await db.update(goals).set(values).where(eq(goals.id, id));
  else await db.insert(goals).values(values);
  refresh();
  return { ok: true, message: "Meta salva" };
}

export async function deleteGoalAction(id: string) {
  await requireUser();
  await db.delete(goals).where(eq(goals.id, id));
  refresh();
}
