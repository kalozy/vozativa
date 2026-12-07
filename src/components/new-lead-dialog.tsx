"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, type ReactNode } from "react";
import { createLeadAction } from "@/actions/leads";
import type { PipelineLite, UserLite } from "@/lib/types";
import { FormError, Modal, SubmitButton } from "./client-ui";
import { LeadFields } from "./lead-fields";
import { buttonClass } from "./ui";

export function NewLeadDialog({
  pipelines,
  team,
  pipelineId,
  stageId,
  openAfter = true,
  trigger,
}: {
  pipelines: PipelineLite[];
  team: UserLite[];
  pipelineId?: string;
  stageId?: string;
  openAfter?: boolean;
  trigger?: (open: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [state, action] = useActionState(createLeadAction, undefined);
  const router = useRouter();

  useEffect(() => {
    if (state?.ok && state.id) {
      setOpen(false);
      setFormKey((k) => k + 1);
      if (openAfter) router.push(`/leads/${state.id}`);
    }
  }, [state, openAfter, router]);

  return (
    <>
      {trigger ? (
        trigger(() => setOpen(true))
      ) : (
        <button onClick={() => setOpen(true)} className={buttonClass("primary")}>
          <Plus className="size-4" />
          <span className="hidden sm:inline">Novo lead</span>
        </button>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="Novo lead" subtitle="Cadastre um expert que você vai prospectar ou que chegou até você." width="max-w-2xl">
        <form key={formKey} action={action} className="space-y-4">
          <LeadFields pipelines={pipelines} team={team} defaults={{ pipelineId, stageId }} />
          <FormError error={state?.error} />
          <div className="flex justify-end gap-2 border-t border-line-2 pt-4">
            <button type="button" onClick={() => setOpen(false)} className={buttonClass("ghost")}>
              Cancelar
            </button>
            <SubmitButton>Salvar lead</SubmitButton>
          </div>
        </form>
      </Modal>
    </>
  );
}
