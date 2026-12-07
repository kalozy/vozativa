import { count, desc, eq } from "drizzle-orm";
import { Download, Search, Users } from "lucide-react";
import Link from "next/link";
import { db, leads, pipelines, stages, users } from "@/db";
import { SOURCES, TEMPERATURES, labelOf } from "@/lib/constants";
import { compactMoney, formatPhone, instagramHandle } from "@/lib/format";
import { leadWhere, type LeadFilterParams } from "@/lib/lead-filters";
import { getPipelines, getTeam } from "@/lib/queries";
import { formatShortDate, relativeDay } from "@/lib/time";
import { AutoForm } from "@/components/auto-form";
import { Avatar, Card, EmptyState, PageHeader, StageBadge, buttonClass, cn } from "@/components/ui";

export const metadata = { title: "Leads" };
const PAGE = 50;

export default async function LeadsPage({ searchParams }: { searchParams: Promise<LeadFilterParams & { page?: string }> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where = leadWhere(sp);
  const [pipelinesList, team] = await Promise.all([getPipelines(), getTeam()]);

  const base = db
    .select({
      id: leads.id,
      name: leads.name,
      expertise: leads.expertise,
      phone: leads.phone,
      instagram: leads.instagram,
      email: leads.email,
      source: leads.source,
      temperature: leads.temperature,
      value: leads.value,
      lastContactAt: leads.lastContactAt,
      createdAt: leads.createdAt,
      touches: leads.touches,
      stageName: stages.name,
      stageColor: stages.color,
      pipelineName: pipelines.name,
      ownerName: users.name,
    })
    .from(leads)
    .innerJoin(stages, eq(leads.stageId, stages.id))
    .innerJoin(pipelines, eq(leads.pipelineId, pipelines.id))
    .leftJoin(users, eq(leads.ownerId, users.id))
    .where(where);

  const [rows, [{ total }]] = await Promise.all([
    base.orderBy(desc(leads.createdAt)).limit(PAGE).offset((page - 1) * PAGE),
    db
      .select({ total: count() })
      .from(leads)
      .innerJoin(stages, eq(leads.stageId, stages.id))
      .innerJoin(pipelines, eq(leads.pipelineId, pipelines.id))
      .where(where),
  ]);

  const selectedPipeline = pipelinesList.find((p) => p.slug === sp.p);
  const stageOptions = selectedPipeline ? selectedPipeline.stages : pipelinesList.flatMap((p) => p.stages.map((s) => ({ ...s, name: `${s.name} (${p.name.split(" ")[0]})` })));
  const qs = new URLSearchParams(Object.entries(sp).filter(([k, v]) => v && k !== "page") as [string, string][]);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const hasFilters = [...qs.keys()].length > 0;

  return (
    <>
      <PageHeader title="Leads" subtitle={`${total} ${total === 1 ? "lead encontrado" : "leads encontrados"}`}>
        <a href={`/api/export/leads?${qs.toString()}`} className={buttonClass("secondary")}>
          <Download className="size-4" />
          Exportar CSV
        </a>
      </PageHeader>

      <Card className="mb-4 p-3">
        <AutoForm action="/leads" className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-subtle" />
            <input type="search" name="q" defaultValue={sp.q} placeholder="Nome, e-mail, @, telefone…" className="field h-9 pl-8" />
          </div>
          <select name="p" defaultValue={sp.p ?? ""} className="field h-9 w-auto">
            <option value="">Todas as ofertas</option>
            {pipelinesList.map((p) => (
              <option key={p.id} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>
          <select name="etapa" defaultValue={sp.etapa ?? ""} className="field h-9 w-auto max-w-[220px]">
            <option value="">Todas as etapas</option>
            {stageOptions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select name="status" defaultValue={sp.status ?? ""} className="field h-9 w-auto">
            <option value="">Qualquer status</option>
            <option value="aberto">Em andamento</option>
            <option value="ganho">Ganhos</option>
            <option value="perdido">Perdidos</option>
          </select>
          <select name="origem" defaultValue={sp.origem ?? ""} className="field h-9 w-auto">
            <option value="">Todas as origens</option>
            {SOURCES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <select name="temp" defaultValue={sp.temp ?? ""} className="field h-9 w-auto">
            <option value="">Temperatura</option>
            {TEMPERATURES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          {team.length > 1 && (
            <select name="resp" defaultValue={sp.resp ?? ""} className="field h-9 w-auto">
              <option value="">Responsável</option>
              {team.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          )}
          {hasFilters && (
            <Link href="/leads" className="px-2 text-xs font-semibold text-muted hover:text-ink">
              Limpar
            </Link>
          )}
        </AutoForm>
      </Card>

      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState
            icon={<Users className="size-5" />}
            title={hasFilters ? "Nenhum lead com esses filtros" : "Nenhum lead ainda"}
            text={hasFilters ? "Ajuste ou limpe os filtros." : "Cadastre pelo botão “Novo lead” ou compartilhe o formulário de aplicação."}
            className="py-16"
          />
        ) : (
          <div className="scrollbar-thin overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead>
                <tr className="border-b border-line-2 bg-paper text-[11px] font-semibold uppercase tracking-wider text-subtle">
                  <th className="px-5 py-3">Lead</th>
                  <th className="px-3 py-3">Contato</th>
                  <th className="px-3 py-3">Etapa</th>
                  <th className="px-3 py-3">Origem</th>
                  <th className="px-3 py-3 text-right">Valor</th>
                  <th className="px-3 py-3">Último contato</th>
                  <th className="px-5 py-3 text-right">Entrada</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-2">
                {rows.map((l) => {
                  const temp = TEMPERATURES.find((t) => t.value === l.temperature);
                  const ig = instagramHandle(l.instagram);
                  return (
                    <tr key={l.id} className="group transition hover:bg-paper">
                      <td className="px-5 py-3">
                        <Link href={`/leads/${l.id}`} className="flex items-center gap-3">
                          <Avatar name={l.name} size="sm" />
                          <div className="min-w-0">
                            <p className="flex items-center gap-1.5 truncate font-semibold text-ink group-hover:text-gold-700">
                              {l.name}
                              {temp && <span className={cn("size-1.5 rounded-full", temp.dot)} title={temp.label} />}
                            </p>
                            <p className="truncate text-xs text-muted">{l.expertise || l.pipelineName}</p>
                          </div>
                        </Link>
                      </td>
                      <td className="px-3 py-3 text-xs text-muted">
                        <p className="tabular">{l.phone ? formatPhone(l.phone) : l.email ?? "—"}</p>
                        {ig && <p className="text-subtle">@{ig}</p>}
                      </td>
                      <td className="px-3 py-3">
                        <StageBadge name={l.stageName} color={l.stageColor} />
                      </td>
                      <td className="px-3 py-3 text-xs text-muted">{labelOf(SOURCES, l.source)}</td>
                      <td className="tabular px-3 py-3 text-right text-xs font-semibold text-ink">{l.value ? compactMoney(l.value) : "—"}</td>
                      <td className="px-3 py-3 text-xs text-muted">
                        {l.lastContactAt ? relativeDay(l.lastContactAt) : <span className="font-semibold text-gold-700">sem contato</span>}
                        {l.touches > 0 && <span className="text-subtle"> · {l.touches}×</span>}
                      </td>
                      <td className="px-5 py-3 text-right text-xs text-muted">{formatShortDate(l.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {pages > 1 && (
          <div className="flex items-center justify-between border-t border-line-2 px-5 py-3 text-xs text-muted">
            <span>
              Página {page} de {pages}
            </span>
            <div className="flex gap-2">
              {page > 1 && (
                <Link href={`/leads?${new URLSearchParams({ ...Object.fromEntries(qs), page: String(page - 1) })}`} className={buttonClass("secondary", "sm")}>
                  Anterior
                </Link>
              )}
              {page < pages && (
                <Link href={`/leads?${new URLSearchParams({ ...Object.fromEntries(qs), page: String(page + 1) })}`} className={buttonClass("secondary", "sm")}>
                  Próxima
                </Link>
              )}
            </div>
          </div>
        )}
      </Card>
    </>
  );
}
