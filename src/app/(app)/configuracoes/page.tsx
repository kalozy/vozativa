import { asc, count } from "drizzle-orm";
import { headers } from "next/headers";
import { db, goals, leads, users } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { getPipelines } from "@/lib/queries";
import { toLocalInput } from "@/lib/time";
import { Avatar, Badge, Card, CardHeader, PageHeader } from "@/components/ui";
import { AddUserForm, CopyField, GoalEditor, PasswordForm, StageEditor, UserToggle } from "./client";

export const metadata = { title: "Configurações" };

export default async function SettingsPage() {
  const me = await getCurrentUser();
  const [pipelines, team, goalList, stageCounts] = await Promise.all([
    getPipelines(),
    db.query.users.findMany({ orderBy: asc(users.createdAt), columns: { id: true, name: true, email: true, role: true, active: true } }),
    db.query.goals.findMany({ orderBy: asc(goals.order) }),
    db.select({ stageId: leads.stageId, n: count() }).from(leads).groupBy(leads.stageId),
  ]);
  const counts = Object.fromEntries(stageCounts.map((s) => [s.stageId, s.n]));

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "seu-dominio.vercel.app";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const base = `${proto}://${host}`;
  const apiReady = !!process.env.LEADS_API_KEY;
  const isAdmin = me?.role === "ADMIN";

  const curl = `curl -X POST ${base}/api/leads \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: SUA_LEADS_API_KEY" \\
  -d '{"name":"Maria Souza","phone":"11999999999","email":"maria@email.com","expertise":"Nutricionista","source":"ANUNCIO","pipeline":"projetos","utm_campaign":"lancamento-jan"}'`;

  return (
    <>
      <PageHeader title="Configurações" subtitle="Etapas, metas, equipe e captação de leads." />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {pipelines.map((p) => (
          <Card key={p.id}>
            <CardHeader title={`Etapas · ${p.name}`} subtitle="Renomeie, reordene, troque a cor ou defina automações." />
            <StageEditor pipelineId={p.id} stages={p.stages} counts={counts} />
          </Card>
        ))}
      </div>

      <Card className="mt-6" id="metas">
        <CardHeader title="Metas" subtitle="Conta os leads que chegaram à etapa de ganho dentro do período. Use “Turma” para metas de vagas por turma." />
        <GoalEditor
          pipelines={pipelines.map((p) => ({ id: p.id, name: p.name }))}
          goals={goalList.map((g) => ({
            id: g.id,
            title: g.title,
            metric: g.metric,
            target: g.target,
            pipelineId: g.pipelineId,
            cohort: g.cohort,
            startDate: toLocalInput(g.startDate).slice(0, 10),
            endDate: toLocalInput(g.endDate).slice(0, 10),
          }))}
        />
      </Card>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Captação de leads" subtitle="Leads chegam direto na primeira etapa do pipeline, já com origem e UTM." />
          <div className="space-y-5 px-5 pb-5">
            <div>
              <p className="text-xs font-semibold text-ink">Formulário de aplicação (público)</p>
              <p className="mb-2 mt-0.5 text-xs text-muted">
                Use na bio, nos anúncios e nas palestras. Adicione <code className="rounded bg-line-2 px-1">?origem=PALESTRA</code> ou UTMs ao link para rastrear a fonte.
              </p>
              <CopyField value={`${base}/aplicacao`} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-xs font-semibold text-ink">Webhook (landing pages, Make, n8n, Zapier)</p>
                {apiReady ? (
                  <Badge className="bg-emerald-50 text-emerald-700 ring-emerald-200">Ativo</Badge>
                ) : (
                  <Badge className="bg-amber-50 text-amber-700 ring-amber-200">Defina LEADS_API_KEY</Badge>
                )}
              </div>
              <p className="mb-2 mt-0.5 text-xs text-muted">
                POST com JSON. Campos: name (obrigatório), phone, email, instagram, expertise, source, pipeline (projetos | formacao), notes, utm_*.
              </p>
              <CopyField value={curl} multiline />
            </div>
          </div>
        </Card>

        <div className="space-y-6">
          <Card className="overflow-hidden">
            <CardHeader title="Equipe" subtitle="Quem pode acessar o painel." />
            <ul className="divide-y divide-line-2 border-t border-line-2">
              {team.map((u) => (
                <li key={u.id} className="flex items-center gap-3 px-5 py-3">
                  <Avatar name={u.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">
                      {u.name} {u.id === me?.id && <span className="text-xs font-medium text-subtle">(você)</span>}
                    </p>
                    <p className="truncate text-xs text-muted">{u.email}</p>
                  </div>
                  <Badge>{u.role === "ADMIN" ? "Admin" : "Equipe"}</Badge>
                  {isAdmin && u.id !== me?.id && <UserToggle id={u.id} active={u.active} />}
                </li>
              ))}
            </ul>
            {isAdmin && <AddUserForm />}
          </Card>
          <Card>
            <CardHeader title="Minha senha" />
            <PasswordForm />
          </Card>
        </div>
      </div>
    </>
  );
}
