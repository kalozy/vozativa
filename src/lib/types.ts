export type StageLite = { id: string; name: string; color: string; type: string; order: number; automation: string | null };
export type PipelineLite = { id: string; name: string; slug: string; stages: StageLite[] };
export type UserLite = { id: string; name: string };
export type LeadOption = { id: string; name: string; sub?: string | null };
