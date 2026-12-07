"use client";

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { CalendarClock, Clock3, Filter, MessageCircle, Plus, Repeat2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { moveLeadAction } from "@/actions/leads";
import { Modal } from "@/components/client-ui";
import { NewLeadDialog } from "@/components/new-lead-dialog";
import { Avatar, buttonClass, cn } from "@/components/ui";
import { TEMPERATURES } from "@/lib/constants";
import { compactMoney, whatsappLink } from "@/lib/format";
import { relativeDay, startOfDay } from "@/lib/time";
import type { PipelineLite, UserLite } from "@/lib/types";

export type KanbanLead = {
  id: string;
  name: string;
  expertise: string | null;
  temperature: string;
  value: number | null;
  stageId: string;
  stageChangedAt: string;
  touches: number;
  phone: string | null;
  ownerId: string | null;
  source: string;
  nextTask: { dueAt: string; title: string } | null;
  nextCall: string | null;
};

const LOST_REASONS = ["Sem orçamento agora", "Escolheu outra solução", "Não respondeu mais", "Timing / vai deixar para depois", "Não é o perfil"];

export function Kanban({
  pipeline,
  pipelines,
  team,
  initial,
}: {
  pipeline: PipelineLite;
  pipelines: PipelineLite[];
  team: UserLite[];
  initial: KanbanLead[];
}) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [pendingLost, setPendingLost] = useState<{ leadId: string; stageId: string; prev: string } | null>(null);
  const [reason, setReason] = useState("");
  const [owner, setOwner] = useState("");
  const [temp, setTemp] = useState("");
  const [q, setQ] = useState("");
  const [, start] = useTransition();

  useEffect(() => setItems(initial), [initial]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
  );

  const filtered = useMemo(
    () =>
      items.filter(
        (l) =>
          (!owner || l.ownerId === owner) &&
          (!temp || l.temperature === temp) &&
          (!q || `${l.name} ${l.expertise ?? ""}`.toLowerCase().includes(q.toLowerCase())),
      ),
    [items, owner, temp, q],
  );

  const stageMap = new Map(pipeline.stages.map((s) => [s.id, s]));
  const active = items.find((i) => i.id === activeId) ?? null;

  function move(leadId: string, stageId: string, lostReason?: string) {
    setItems((prev) =>
      prev.map((l) => (l.id === leadId ? { ...l, stageId, stageChangedAt: new Date().toISOString() } : l)),
    );
    start(async () => {
      await moveLeadAction(leadId, stageId, lostReason);
      router.refresh();
    });
  }

  function onDragStart(e: DragStartEvent) {
    setActiveId(String(e.active.id));
  }

  function onDragEnd(e: DragEndEvent) {
    setActiveId(null);
    const leadId = String(e.active.id);
    const stageId = e.over ? String(e.over.id) : null;
    const lead = items.find((l) => l.id === leadId);
    if (!lead || !stageId || lead.stageId === stageId) return;
    if (stageMap.get(stageId)?.type === "LOST") {
      setItems((prev) => prev.map((l) => (l.id === leadId ? { ...l, stageId } : l)));
      setPendingLost({ leadId, stageId, prev: lead.stageId });
      setReason("");
      return;
    }
    move(leadId, stageId);
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-muted">
          <Filter className="size-3.5" />
          Filtros
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtrar por nome…" className="field h-8 w-44 py-1 text-xs" />
        <select value={owner} onChange={(e) => setOwner(e.target.value)} className="field h-8 w-auto py-1 text-xs">
          <option value="">Todos os responsáveis</option>
          {team.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
        <select value={temp} onChange={(e) => setTemp(e.target.value)} className="field h-8 w-auto py-1 text-xs">
          <option value="">Qualquer temperatura</option>
          {TEMPERATURES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        <span className="ml-auto text-xs text-muted">{filtered.length} leads</span>
      </div>

      <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setActiveId(null)}>
        <div className="scrollbar-thin -mx-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <div className="flex min-h-[60vh] gap-3">
            {pipeline.stages.map((stage) => {
              const cards = filtered.filter((l) => l.stageId === stage.id);
              const total = cards.reduce((a, l) => a + (l.value ?? 0), 0);
              return (
                <Column key={stage.id} id={stage.id} closed={stage.type !== "OPEN"}>
                  <div className="flex items-center gap-2 px-1 pb-2.5">
                    <span className="size-2 rounded-full" style={{ backgroundColor: stage.color }} />
                    <p className="flex-1 truncate text-[13px] font-bold text-ink" title={stage.name}>
                      {stage.name}
                    </p>
                    <span className="tabular rounded-md bg-white px-1.5 py-0.5 text-[11px] font-bold text-muted ring-1 ring-line">
                      {cards.length}
                    </span>
                    <NewLeadDialog
                      pipelines={pipelines}
                      team={team}
                      pipelineId={pipeline.id}
                      stageId={stage.id}
                      openAfter={false}
                      trigger={(open) => (
                        <button onClick={open} className="rounded-md p-1 text-subtle transition hover:bg-white hover:text-ink" title="Adicionar lead nesta etapa">
                          <Plus className="size-3.5" />
                        </button>
                      )}
                    />
                  </div>
                  {total > 0 && <p className="tabular -mt-1.5 px-1 pb-2.5 text-[11px] font-semibold text-muted">{compactMoney(total)}</p>}
                  <div className="flex flex-col gap-2">
                    {cards.map((lead) => (
                      <DraggableCard key={lead.id} lead={lead} team={team} onOpen={() => router.push(`/leads/${lead.id}`)} />
                    ))}
                    {cards.length === 0 && (
                      <div className="rounded-xl border border-dashed border-line px-3 py-6 text-center text-[11px] text-subtle">
                        Arraste um lead para cá
                      </div>
                    )}
                  </div>
                </Column>
              );
            })}
          </div>
        </div>
        <DragOverlay dropAnimation={null}>
          {active ? (
            <div className="w-[264px] rotate-[1.5deg]">
              <LeadCard lead={active} team={team} dragging />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      <Modal
        open={!!pendingLost}
        onClose={() => {
          if (pendingLost) setItems((prev) => prev.map((l) => (l.id === pendingLost.leadId ? { ...l, stageId: pendingLost.prev } : l)));
          setPendingLost(null);
        }}
        title="Marcar como perdido"
        subtitle="Registrar o motivo ajuda a entender o que ajustar na oferta."
        width="max-w-md"
      >
        <div className="flex flex-wrap gap-2">
          {LOST_REASONS.map((r) => (
            <button
              key={r}
              onClick={() => setReason(r)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-semibold ring-1 transition",
                reason === r ? "bg-ink text-white ring-ink" : "bg-white text-muted ring-line hover:text-ink",
              )}
            >
              {r}
            </button>
          ))}
        </div>
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} className="field mt-3" placeholder="Ou descreva o motivo…" />
        <div className="mt-4 flex justify-end gap-2">
          <button
            className={buttonClass("ghost")}
            onClick={() => {
              if (pendingLost) setItems((prev) => prev.map((l) => (l.id === pendingLost.leadId ? { ...l, stageId: pendingLost.prev } : l)));
              setPendingLost(null);
            }}
          >
            Cancelar
          </button>
          <button
            className={buttonClass("danger")}
            onClick={() => {
              if (pendingLost) move(pendingLost.leadId, pendingLost.stageId, reason.trim() || undefined);
              setPendingLost(null);
            }}
          >
            Confirmar perda
          </button>
        </div>
      </Modal>
    </>
  );
}

function Column({ id, children, closed }: { id: string; children: React.ReactNode; closed: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex w-[280px] shrink-0 flex-col rounded-2xl p-2.5 transition",
        closed ? "bg-line-2/50" : "bg-[#efebe3]",
        isOver && "bg-gold-100/80 ring-2 ring-gold-300",
      )}
    >
      {children}
    </div>
  );
}

function DraggableCard({ lead, team, onOpen }: { lead: KanbanLead; team: UserLite[]; onOpen: () => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: lead.id });
  return (
    <div ref={setNodeRef} {...attributes} {...listeners} onClick={onOpen} className={cn("touch-manipulation outline-none", isDragging && "opacity-30")}>
      <LeadCard lead={lead} team={team} />
    </div>
  );
}

function LeadCard({ lead, team, dragging }: { lead: KanbanLead; team: UserLite[]; dragging?: boolean }) {
  const temp = TEMPERATURES.find((t) => t.value === lead.temperature);
  const owner = team.find((u) => u.id === lead.ownerId);
  const days = Math.floor((Date.now() - new Date(lead.stageChangedAt).getTime()) / 86_400_000);
  const taskOverdue = lead.nextTask && new Date(lead.nextTask.dueAt) < startOfDay(new Date());
  const wa = whatsappLink(lead.phone);

  return (
    <div
      className={cn(
        "group cursor-grab rounded-xl border border-line bg-white p-3 shadow-card transition hover:border-[#d8cfbf] hover:shadow-md active:cursor-grabbing",
        dragging && "shadow-pop",
      )}
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-bold text-ink">{lead.name}</p>
          {lead.expertise && <p className="truncate text-xs text-muted">{lead.expertise}</p>}
        </div>
        {temp && <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", temp.dot)} title={temp.label} />}
      </div>

      {(lead.nextCall || lead.nextTask) && (
        <div
          className={cn(
            "mt-2.5 flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold",
            lead.nextCall ? "bg-gold-50 text-gold-700" : taskOverdue ? "bg-rose-50 text-rose-700" : "bg-paper text-muted",
          )}
        >
          {lead.nextCall ? <CalendarClock className="size-3.5" /> : <Clock3 className="size-3.5" />}
          <span className="truncate">
            {lead.nextCall ? `Call ${relativeDay(lead.nextCall, true)}` : `${lead.nextTask!.title} · ${relativeDay(lead.nextTask!.dueAt)}`}
          </span>
        </div>
      )}

      <div className="mt-2.5 flex items-center gap-2 text-[11px] text-subtle">
        {lead.value ? <span className="tabular font-bold text-ink">{compactMoney(lead.value)}</span> : null}
        <span title="Dias nesta etapa">{days === 0 ? "hoje" : `${days}d na etapa`}</span>
        {lead.touches > 0 && (
          <span className="inline-flex items-center gap-0.5" title="Contatos feitos">
            <Repeat2 className="size-3" />
            {lead.touches}
          </span>
        )}
        <span className="ml-auto flex items-center gap-1.5">
          {wa && (
            <a
              href={wa}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              className="rounded-md p-1 text-subtle opacity-0 transition hover:bg-emerald-50 hover:text-emerald-600 group-hover:opacity-100"
              title="Abrir WhatsApp"
            >
              <MessageCircle className="size-3.5" />
            </a>
          )}
          {owner && <Avatar name={owner.name} size="sm" className="!size-5 !text-[8px]" />}
        </span>
      </div>
    </div>
  );
}
