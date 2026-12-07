import { count } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, users } from "@/db";
import { AuthShell } from "@/components/auth-shell";
import { SetupForm } from "./setup-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Primeiro acesso" };

export default async function SetupPage() {
  const [{ total }] = await db.select({ total: count() }).from(users);
  if (total > 0) redirect("/login");
  return (
    <AuthShell
      title="Primeiro acesso"
      subtitle="Crie a conta de administradora. Os pipelines, etapas e metas do plano já vêm prontos."
    >
      <SetupForm />
    </AuthShell>
  );
}
