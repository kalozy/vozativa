"use server";

import bcrypt from "bcryptjs";
import { count, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, users } from "@/db";
import { createSession, destroySession } from "@/lib/auth";
import { bootstrapWorkspace } from "@/lib/defaults";
import { str } from "@/lib/format";
import type { ActionState } from "./types";

export async function loginAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const email = str(fd.get("email"))?.toLowerCase();
  const password = String(fd.get("password") ?? "");
  if (!email || !password) return { error: "Informe e-mail e senha." };

  const user = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return { error: "E-mail ou senha incorretos." };
  }
  if (!user.active) return { error: "Este acesso foi desativado." };

  await createSession({ id: user.id, name: user.name, role: user.role });
  redirect("/");
}

export async function setupAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const [{ total }] = await db.select({ total: count() }).from(users);
  if (total > 0) return { error: "O sistema já foi configurado. Faça login." };

  const name = str(fd.get("name"));
  const email = str(fd.get("email"))?.toLowerCase();
  const password = String(fd.get("password") ?? "");
  if (!name || !email) return { error: "Preencha nome e e-mail." };
  if (password.length < 8) return { error: "A senha precisa ter pelo menos 8 caracteres." };

  const hash = await bcrypt.hash(password, 10);
  const user = await db.transaction(async (tx) => {
    const [u] = await tx
      .insert(users)
      .values({ name, email, password: hash, role: "ADMIN" })
      .returning();
    await bootstrapWorkspace(tx);
    return u;
  });

  await createSession({ id: user.id, name: user.name, role: user.role });
  redirect("/");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}
