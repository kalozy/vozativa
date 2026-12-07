import { redirect } from "next/navigation";
import { Shell } from "@/components/shell";
import { getCurrentUser } from "@/lib/auth";
import { getPipelines, getShellCounts, getTeam } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const [pipelines, team, counts] = await Promise.all([getPipelines(), getTeam(), getShellCounts()]);
  return (
    <Shell user={user} pipelines={pipelines} team={team} counts={counts}>
      {children}
    </Shell>
  );
}
