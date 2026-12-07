"use client";

import { Check, Trash2 } from "lucide-react";
import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { deleteTaskAction, toggleTaskAction } from "@/actions/tasks";
import { TASK_TYPES, labelOf } from "@/lib/constants";
import { relativeDay, startOfDay } from "@/lib/time";
import { cn } from "./ui";

export type TaskRow = {
  id: string;
  title: string;
  type: string;
  dueAt: string | Date;
  done: boolean;
  lead?: { id: string; name: string } | null;
};

export function TaskItem({ task, showLead = true }: { task: TaskRow; showLead?: boolean }) {
  const [pending, start] = useTransition();
  const [done, setDone] = useOptimistic(task.done);
  const due = new Date(task.dueAt);
  const overdue = !done && due < startOfDay(new Date());
  const today = !done && !overdue && relativeDay(due).startsWith("hoje");

  return (
    <div className={cn("group flex items-start gap-3 px-5 py-3 transition hover:bg-paper", pending && "opacity-60")}>
      <button
        onClick={() =>
          start(async () => {
            setDone(!done);
            await toggleTaskAction(task.id, !done);
          })
        }
        className={cn(
          "mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-md border-[1.5px] transition",
          done ? "border-emerald-500 bg-emerald-500 text-white" : "border-[#cfc6b6] bg-white hover:border-gold-500",
        )}
        aria-label={done ? "Reabrir tarefa" : "Concluir tarefa"}
      >
        {done && <Check className="size-3" strokeWidth={3} />}
      </button>
      <div className="min-w-0 flex-1">
        <p className={cn("text-sm font-medium leading-snug text-ink", done && "text-subtle line-through")}>{task.title}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted">
          <span className={cn("font-semibold", overdue && "text-rose-600", today && "text-gold-700")}>
            {overdue ? `Atrasada · ${relativeDay(due)}` : relativeDay(due, true)}
          </span>
          <span className="text-line">•</span>
          <span>{labelOf(TASK_TYPES, task.type)}</span>
          {showLead && task.lead && (
            <>
              <span className="text-line">•</span>
              <Link href={`/leads/${task.lead.id}`} className="font-semibold text-ink/80 hover:text-gold-700 hover:underline">
                {task.lead.name}
              </Link>
            </>
          )}
        </div>
      </div>
      <button
        onClick={() => start(() => deleteTaskAction(task.id))}
        className="rounded-md p-1 text-subtle opacity-0 transition hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100"
        aria-label="Excluir tarefa"
      >
        <Trash2 className="size-3.5" />
      </button>
    </div>
  );
}
