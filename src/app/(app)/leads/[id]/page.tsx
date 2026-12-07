import { asc, desc, eq } from "drizzle-orm";
import { ArrowLeft, AtSign, CalendarClock, Mail, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { activities, calls, db, leads, tasks } from "@/db";
import { ACTIVITY_TYPES, EXPERIENCE, SOURCES, TEMPERATURES, labelOf } from "@/lib/constants";
import { formatPhone, instagramHandle, money, whatsappLink } from "@/lib/format";
import { getPipelines, getTeam } from "@/lib/queries";
import { formatDate, formatDateTime, relativeDay } from "@/lib/time";
import { CallListRow, ScheduleCallDialog } from "@/components/call-dialogs";
import { TaskItem } from "@/components/task-item";
import { Avatar, Badge, Card, CardHeader, EmptyState, buttonClass, cn } from "@/components/ui";
import { ActivityComposer, AddTask, DeleteLead, EditLead, PipelineSwitch, StageStepper } from "./client";

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lead = await db.query.leads.findFirst({
    where: eq(leads.id, id),
    with: {
      stage: true,
      owner: { columns: { id: true, name: true } },
      activities: { orderBy: desc(activities.createdAt), with: { user: { columns: { name: true } } } },
      tasks: { orderBy: [asc(tasks.done), asc(tasks.dueAt)] },
      calls: { orderBy: desc(calls.scheduledAt) },
    },
  });
  if (!lead) notFound();

  const [pipelines, team] = await Promise.all([getPipelines(), getTeam()]);
  const pipeline = pipelines.find((p) => p.id === lead.pipelineId)!;
  const temp = TEMPERATURES.find((t) => t.value === lead.temperature);
  const wa = whatsappLink(lead.phone, `Oi ${lead.name.split(" ")[0]}, tudo bem? Aqui é da Voz Ativa.`);
  const ig = instagramHandle(lead.instagram);
  const now = new Date();
  const upcoming = lead.calls.filter((c) => c.status === "AGENDADA" && c.scheduledAt >= now).reverse();
  const pastCalls = lead.calls.filter((c) => !(c.status === "AGENDADA" && c.scheduledAt >= now));
  const openTasks = lead.tasks.filter((t) => !t.done);
  const doneTasks = lead.tasks.filter((t) => t.done).slice(0, 5);
  const leadRef = { id: lead.id, name: lead.name };

  const info: [string, React.ReactNode][] = [
    ["WhatsApp", lead.phone ? formatPhone(lead.phone) : null],
    ["E-mail", lead.email],
    ["Instagram", ig ? `@${ig}` : null],
    ["Especialidade", lead.expertise],
    ["Momento", lead.experience ? labelOf(EXPERIENCE, lead.experience) : null],
    ["Cidade", lead.city],
    ["Origem", labelOf(SOURCES, lead.source)],
    ["Valor estimado", lead.value ? money(lead.value) : null],
    ["Turma", lead.cohort],
    ["Responsável", lead.owner?.name],
    ["Contatos feitos", `${lead.touches}${lead.lastContactAt ? ` · último ${relativeDay(lead.lastContactAt)}` : ""}`],
    ["Entrou em", formatDate(lead.createdAt)],
    ...(lead.utmCampaign || lead.utmSource
      ? ([["Campanha", [lead.utmSource, lead.utmMedium, lead.utmCampaign].filter(Boolean).join(" / ")]] as [string, string][])
      : []),
    ...(lead.lostReason ? ([["Motivo da perda", lead.lostReason]] as [string, string][]) : []),
  ];

  return (
    <>
      <Link href="/leads" className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink">
        <ArrowLeft className="size-3.5" />
        Leads
      </Link>

      {/* Cabeçalho */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4">
            <Avatar name={lead.name} size="lg" />
            <div className="min-w-0">
              <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">{lead.name}</h1>
              <p className="mt-0.5 text-sm text-muted">{lead.expertise || "Especialidade não informada"}</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <PipelineSwitch leadId={lead.id} pipelines={pipelines} currentId={lead.pipelineId} />
                {temp && (
                  <Badge className={temp.chip}>
                    <span className={cn("size-1.5 rounded-full", temp.dot)} />
                    {temp.label}
                  </Badge>
                )}
                <span className="text-xs text-subtle">na etapa há {relativeDay(lead.stageChangedAt).replace("há ", "").replace("hoje", "menos de 1 dia")}</span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {wa && (
              <a href={wa} target="_blank" rel="noreferrer" className={buttonClass("secondary", "md", "text-emerald-700")}>
                <MessageCircle className="size-4" />
                WhatsApp
              </a>
            )}
            {lead.phone && (
              <a href={`tel:${lead.phone}`} className={buttonClass("secondary")} title="Ligar">
                <Phone className="size-4" />
              </a>
            )}
            {lead.email && (
              <a href={`mailto:${lead.email}`} className={buttonClass("secondary")} title="E-mail">
                <Mail className="size-4" />
              </a>
            )}
            {ig && (
              <a href={`https://instagram.com/${ig}`} target="_blank" rel="noreferrer" className={buttonClass("secondary")} title="Instagram">
                <AtSign className="size-4" />
              </a>
            )}
            <ScheduleCallDialog lead={leadRef} />
          </div>
        </div>
        <div className="mt-6">
          <StageStepper leadId={lead.id} stages={pipeline.stages} currentId={lead.stageId} />
        </div>
      </Card>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Linha do tempo */}
        <div className="space-y-4 xl:col-span-2">
          <ActivityComposer leadId={lead.id} />
          <Card>
            <CardHeader title="Histórico" subtitle={`${lead.activities.length} registros`} />
            {lead.activities.length === 0 ? (
              <EmptyState title="Sem registros ainda" />
            ) : (
              <ol className="relative px-5 pb-5">
                <span className="absolute bottom-6 left-[31px] top-2 w-px bg-line-2" />
                {lead.activities.map((a) => {
                  const t = ACTIVITY_TYPES[a.type] ?? ACTIVITY_TYPES.NOTE;
                  return (
                    <li key={a.id} className="relative flex gap-3 py-2.5">
                      <span className="relative z-10 mt-1 flex size-[14px] shrink-0 items-center justify-center rounded-full bg-white ring-4 ring-white">
                        <span className={cn("size-2.5 rounded-full", a.type === "STAGE" ? "bg-gold-500" : a.type === "NOTE" ? "bg-stone-300" : "bg-ink/60")} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide", t.tone)}>{t.label}</span>
                          <span className="text-[11px] text-subtle">
                            {formatDateTime(a.createdAt)}
                            {a.user ? ` · ${a.user.name.split(" ")[0]}` : ""}
                          </span>
                        </div>
                        <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink/90">{a.content}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </Card>
        </div>

        {/* Lateral */}
        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Calls"
              subtitle={upcoming.length ? `Próxima ${relativeDay(upcoming[0].scheduledAt, true)}` : "Nenhuma call futura"}
              action={
<ScheduleCallDialog lead={leadRef} variant="link" />
              }
            />
            {lead.calls.length === 0 ? (
              <EmptyState icon={<CalendarClock className="size-5" />} title="Nenhuma call" text="Agende o diagnóstico para entender público, oferta e escopo." className="pt-2" />
            ) : (
              <div className="pb-2">
                {[...upcoming, ...pastCalls].map((c) => (
                  <CallListRow key={c.id} call={{ ...c, lead: leadRef }} />
                ))}
              </div>
            )}
          </Card>

          <Card>
            <CardHeader title="Tarefas" subtitle={openTasks.length ? `${openTasks.length} pendente(s)` : "Nenhuma pendente"} />
            <div className="border-t border-line-2">
              {openTasks.map((t) => (
                <TaskItem key={t.id} task={t} showLead={false} />
              ))}
              {doneTasks.length > 0 && (
                <details className="group">
                  <summary className="cursor-pointer list-none px-5 py-2 text-[11px] font-semibold text-subtle hover:text-ink">
                    {doneTasks.length} concluída(s)
                  </summary>
                  {doneTasks.map((t) => (
                    <TaskItem key={t.id} task={t} showLead={false} />
                  ))}
                </details>
              )}
              <AddTask leadId={lead.id} />
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Dados do lead"
              action={
                <EditLead
                  leadId={lead.id}
                  pipelines={pipelines}
                  team={team}
                  defaults={{
                    name: lead.name,
                    phone: lead.phone,
                    email: lead.email,
                    instagram: lead.instagram,
                    expertise: lead.expertise,
                    experience: lead.experience,
                    city: lead.city,
                    source: lead.source,
                    temperature: lead.temperature,
                    value: lead.value,
                    cohort: lead.cohort,
                    notes: lead.notes,
                    ownerId: lead.ownerId,
                  }}
                />
              }
            />
            <dl className="px-5 pb-4">
              {info.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-line-2 py-2 text-sm last:border-0">
                  <dt className="shrink-0 text-xs text-muted">{k}</dt>
                  <dd className={cn("min-w-0 break-words text-right text-xs font-semibold", v ? "text-ink" : "text-subtle")}>{v || "—"}</dd>
                </div>
              ))}
            </dl>
            {lead.notes && (
              <div className="mx-5 mb-5 rounded-lg bg-paper p-3 text-xs leading-relaxed text-ink/85 ring-1 ring-line-2">
                <p className="mb-1 font-semibold text-muted">Observações</p>
                <p className="whitespace-pre-wrap">{lead.notes}</p>
              </div>
            )}
          </Card>
          <div className="text-center">
            <DeleteLead leadId={lead.id} name={lead.name} />
          </div>
        </div>
      </div>
    </>
  );
}
