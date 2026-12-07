import { count } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, users } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Entrar" };

export default async function LoginPage() {
  const [{ total }] = await db.select({ total: count() }).from(users);
  if (total === 0) redirect("/setup");
  if (await getCurrentUser()) redirect("/");
  return (
    <AuthShell title="Entrar no painel" subtitle="Use o e-mail e a senha cadastrados.">
      <LoginForm />
    </AuthShell>
  );
}
