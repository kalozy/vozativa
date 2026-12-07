export type Option = { value: string; label: string };

export const SOURCES = [
  { value: "PROSPECCAO", label: "Prospecção direta" },
  { value: "INDICACAO", label: "Indicação" },
  { value: "PARCEIRO", label: "Parceiro / comunidade" },
  { value: "CONTEUDO", label: "Conteúdo / Instagram" },
  { value: "PALESTRA", label: "Palestra / evento" },
  { value: "IMERSAO", label: "Imersão" },
  { value: "FORMULARIO", label: "Formulário do site" },
  { value: "ANUNCIO", label: "Tráfego pago" },
  { value: "OUTRO", label: "Outro" },
] as const satisfies readonly Option[];

export const TEMPERATURES = [
  { value: "FRIO", label: "Frio", dot: "bg-sky-400", chip: "bg-sky-50 text-sky-700 ring-sky-200" },
  { value: "MORNO", label: "Morno", dot: "bg-amber-400", chip: "bg-amber-50 text-amber-700 ring-amber-200" },
  { value: "QUENTE", label: "Quente", dot: "bg-rose-500", chip: "bg-rose-50 text-rose-700 ring-rose-200" },
] as const;

export const EXPERIENCE = [
  { value: "ATENDE", label: "Já atende clientes / dá aulas" },
  { value: "FORMACAO", label: "Em formação comprovada" },
  { value: "INICIANDO", label: "Ainda não atende" },
] as const satisfies readonly Option[];

export const CONTACT_CHANNELS = [
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "DM", label: "Direct (Instagram)" },
  { value: "CALL", label: "Ligação" },
  { value: "EMAIL", label: "E-mail" },
] as const satisfies readonly Option[];

export const CONTACT_RESULTS = [
  { value: "SEM_RESPOSTA", label: "Sem resposta" },
  { value: "RESPONDEU", label: "Respondeu" },
  { value: "INTERESSADO", label: "Interessado" },
  { value: "SEM_INTERESSE", label: "Sem interesse agora" },
] as const satisfies readonly Option[];

export const ACTIVITY_TYPES: Record<string, { label: string; tone: string }> = {
  NOTE: { label: "Nota", tone: "bg-stone-100 text-stone-700" },
  CALL: { label: "Ligação", tone: "bg-sky-50 text-sky-700" },
  WHATSAPP: { label: "WhatsApp", tone: "bg-emerald-50 text-emerald-700" },
  EMAIL: { label: "E-mail", tone: "bg-indigo-50 text-indigo-700" },
  DM: { label: "Direct", tone: "bg-fuchsia-50 text-fuchsia-700" },
  MEETING: { label: "Call", tone: "bg-amber-50 text-amber-800" },
  STAGE: { label: "Etapa", tone: "bg-gold-50 text-gold-700" },
  CREATED: { label: "Entrada", tone: "bg-stone-100 text-stone-600" },
  TASK: { label: "Tarefa", tone: "bg-teal-50 text-teal-700" },
};

export const LOG_TYPES = [
  { value: "NOTE", label: "Nota" },
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "CALL", label: "Ligação" },
  { value: "DM", label: "Direct" },
  { value: "EMAIL", label: "E-mail" },
] as const satisfies readonly Option[];

export const TASK_TYPES = [
  { value: "FOLLOW_UP", label: "Follow-up" },
  { value: "LIGAR", label: "Ligar" },
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "EMAIL", label: "E-mail" },
  { value: "PROPOSTA", label: "Enviar proposta" },
  { value: "OUTRO", label: "Outro" },
] as const satisfies readonly Option[];

export const CALL_TYPES = [
  { value: "DIAGNOSTICO", label: "Diagnóstico", color: "#C9963F" },
  { value: "PROPOSTA", label: "Apresentação de proposta", color: "#7C5CC4" },
  { value: "FOLLOW_UP", label: "Follow-up", color: "#3B82C4" },
  { value: "ONBOARDING", label: "Onboarding", color: "#2F9E6E" },
  { value: "OUTRO", label: "Outro", color: "#8A8172" },
] as const;

export const CALL_STATUS = [
  { value: "AGENDADA", label: "Agendada", chip: "bg-sky-50 text-sky-700 ring-sky-200" },
  { value: "REALIZADA", label: "Realizada", chip: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  { value: "NO_SHOW", label: "Não compareceu", chip: "bg-rose-50 text-rose-700 ring-rose-200" },
  { value: "CANCELADA", label: "Cancelada", chip: "bg-stone-100 text-stone-600 ring-stone-200" },
] as const;

export const STAGE_COLORS = [
  "#8A8172", "#C9963F", "#D97745", "#3B82C4", "#7C5CC4",
  "#C4508A", "#2F9E6E", "#0F9BA8", "#B4443C",
];

export const AUTOMATIONS = [
  { value: "", label: "Nenhuma" },
  { value: "CONTACTED", label: "Ao registrar o 1º contato" },
  { value: "CALL_SCHEDULED", label: "Ao agendar uma call" },
  { value: "CALL_DONE", label: "Ao marcar call como realizada" },
] as const;

export function labelOf(list: readonly Option[], value?: string | null) {
  return list.find((o) => o.value === value)?.label ?? value ?? "—";
}

/** Modelos de mensagem para abrir o WhatsApp já com o texto ({nome} é trocado pelo primeiro nome). */
export const MESSAGE_TEMPLATES = [
  {
    id: "primeiro",
    label: "Primeiro contato",
    text: "Oi {nome}, tudo bem? Aqui é a Faby, da Voz Ativa. Vi seu trabalho e fiquei curiosa: você já pensou em transformar o que você ensina em um produto digital? Posso te contar como fazemos isso com outros especialistas?",
  },
  {
    id: "followup",
    label: "Follow-up",
    text: "Oi {nome}! Passando para retomar nossa conversa sobre o seu primeiro lançamento. Faz sentido marcarmos 30 minutos esta semana para eu entender seu público e sua oferta?",
  },
  {
    id: "diagnostico",
    label: "Convite p/ diagnóstico",
    text: "{nome}, que bom falar com você! Vamos marcar a call de diagnóstico? Nela a gente define público, transformação e o escopo do primeiro lançamento. Qual o melhor dia e horário pra você?",
  },
  {
    id: "imersao",
    label: "Pós-imersão",
    text: "Oi {nome}! Obrigada por participar da imersão. A turma acompanhada é o próximo passo para colocar seu produto à venda com a gente do lado. Quer que eu te explique como funciona?",
  },
] as const;
