// Popula o CRM com leads de demonstração para testar o painel.
//   npm run seed:demo            → cria os dados de exemplo
//   npm run seed:demo -- --limpar → remove só os dados de exemplo
// Requer que o primeiro acesso (/setup) já tenha sido feito.
import postgres from "postgres";

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.error("Defina DATABASE_URL");
  process.exit(1);
}
const sql = postgres(url, { max: 1, prepare: false, onnotice: () => {} });
const TAG = "[DEMO]";

if (process.argv.includes("--limpar")) {
  const r = await sql`delete from leads where notes like ${TAG + "%"}`;
  console.log(`✓ ${r.count} leads de demonstração removidos`);
  await sql.end();
  process.exit(0);
}

const [user] = await sql`select id from users order by created_at limit 1`;
if (!user) {
  console.error("Faça o primeiro acesso em /setup antes de rodar o seed.");
  process.exit(1);
}
const stages = await sql`select s.*, p.slug from stages s join pipelines p on p.id = s.pipeline_id order by p."order", s."order"`;
const stage = (slug, order) => stages.find((s) => s.slug === slug && s.order === order);
const won = (slug) => stages.find((s) => s.slug === slug && s.type === "WON");
const lost = (slug) => stages.find((s) => s.slug === slug && s.type === "LOST");

const H = 3600_000;
const D = 24 * H;
const now = Date.now();
const at = (days, hour = 10, min = 0) => {
  // dia relativo, horário de São Paulo (UTC-3)
  const base = new Date(now + days * D);
  const y = base.toLocaleString("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" });
  return new Date(`${y}T${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}:00-03:00`);
};

const people = [
  // [nome, especialidade, origem, pipeline, etapa(order|won|lost), temp, valor, toques, diasCriado]
  ["Marina Albuquerque", "Psicóloga clínica", "INDICACAO", "projetos", 0, "MORNO", 12000, 0, 0],
  ["Renata Figueiredo", "Nutricionista esportiva", "PROSPECCAO", "projetos", 0, "FRIO", null, 0, 1],
  ["Camila Duarte", "Fisioterapeuta pélvica", "PARCEIRO", "projetos", 0, "MORNO", 12000, 0, 2],
  ["Juliana Prates", "Advogada previdenciária", "PROSPECCAO", "projetos", 1, "MORNO", 12000, 2, 9],
  ["Patrícia Moreira", "Professora de inglês", "CONTEUDO", "projetos", 1, "FRIO", null, 1, 6],
  ["Fernanda Lacerda", "Dermatologista", "INDICACAO", "projetos", 2, "QUENTE", 18000, 3, 12],
  ["Luciana Teixeira", "Coach de carreira 40+", "PALESTRA", "projetos", 2, "MORNO", 12000, 2, 10],
  ["Adriana Coelho", "Fonoaudióloga", "PROSPECCAO", "projetos", 3, "QUENTE", 12000, 3, 14],
  ["Beatriz Nogueira", "Terapeuta ocupacional", "PARCEIRO", "projetos", 3, "MORNO", 12000, 2, 11],
  ["Sônia Ribeiro", "Consultora de imagem", "INDICACAO", "projetos", 4, "QUENTE", 15000, 4, 18],
  ["Cristina Valadares", "Contadora para MEIs", "PROSPECCAO", "projetos", 5, "QUENTE", 12000, 5, 21],
  ["Helena Barros", "Personal organizer", "CONTEUDO", "projetos", 5, "MORNO", 12000, 4, 25],
  ["Débora Pacheco", "Psicopedagoga", "INDICACAO", "projetos", 6, "QUENTE", 14000, 6, 28],
  ["Vanessa Campos", "Esteticista", "PARCEIRO", "projetos", "won", "QUENTE", 12000, 6, 35],
  ["Roberta Sales", "Doula e educadora perinatal", "INDICACAO", "projetos", "won", "QUENTE", 13500, 5, 40],
  ["Tatiane Rocha", "Personal trainer", "PROSPECCAO", "projetos", "lost", "FRIO", 12000, 4, 30],
  ["Eliane Machado", "Costureira e modelista", "IMERSAO", "formacao", 0, "MORNO", 1997, 0, 0],
  ["Rosângela Prado", "Confeiteira", "CONTEUDO", "formacao", 1, "MORNO", 1997, 1, 5],
  ["Márcia Fontes", "Pedagoga", "PALESTRA", "formacao", 1, "FRIO", 1997, 0, 3],
  ["Cláudia Peixoto", "Enfermeira", "IMERSAO", "formacao", 2, "QUENTE", 1997, 2, 8],
  ["Silvia Andrade", "Artesã", "IMERSAO", "formacao", 2, "MORNO", 1997, 1, 7],
  ["Denise Carvalho", "Astróloga", "CONTEUDO", "formacao", 3, "QUENTE", 1997, 2, 9],
  ["Regina Lopes", "Professora de yoga", "IMERSAO", "formacao", "won", "QUENTE", 1997, 3, 15],
  ["Ana Paula Viana", "Corretora de imóveis", "PALESTRA", "formacao", "won", "QUENTE", 1997, 3, 16],
  ["Lúcia Mendes", "Florista", "IMERSAO", "formacao", "lost", "FRIO", 1997, 2, 20],
];

let created = 0;
for (const [i, [name, expertise, source, slug, st, temp, value, touches, daysAgo]] of people.entries()) {
  const s = st === "won" ? won(slug) : st === "lost" ? lost(slug) : stage(slug, st);
  const createdAt = at(-daysAgo, 9 + (i % 8), (i * 7) % 60);
  const stageChangedAt =
    st === "won"
      ? at(-(1 + (i % 5)), 11)
      : new Date(Math.min(now, createdAt.getTime() + Math.max(0, daysAgo - (i % 9)) * D * 0.6));
  const phone = `119${String(87000000 + i * 131071).slice(0, 8)}`;
  const first = name.split(" ")[0].toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const [lead] = await sql`
    insert into leads (id, name, email, phone, instagram, expertise, experience, source, temperature, value, cohort,
      notes, touches, last_contact_at, stage_changed_at, won_at, lost_at, lost_reason, pipeline_id, stage_id, owner_id, created_at)
    values (${crypto.randomUUID()}, ${name}, ${first + "@exemplo.com"}, ${phone}, ${"@" + first + ".oficial"}, ${expertise},
      ${slug === "projetos" ? "ATENDE" : i % 2 ? "INICIANDO" : "FORMACAO"}, ${source}, ${temp}, ${value},
      ${slug === "formacao" ? "Turma 1" : null},
      ${TAG + " Lead de demonstração — pode apagar com npm run seed:demo -- --limpar"},
      ${touches}, ${touches ? new Date(stageChangedAt.getTime() - (i % 3) * D) : null}, ${stageChangedAt},
      ${s.type === "WON" ? stageChangedAt : null}, ${s.type === "LOST" ? stageChangedAt : null},
      ${s.type === "LOST" ? "Timing / vai deixar para depois" : null},
      ${s.pipeline_id}, ${s.id}, ${user.id}, ${createdAt})
    returning id`;
  created++;

  await sql`insert into activities (id, lead_id, user_id, type, content, created_at)
    values (${crypto.randomUUID()}, ${lead.id}, ${user.id}, 'CREATED', 'Lead cadastrado manualmente', ${createdAt})`;
  for (let t = 0; t < touches; t++) {
    const when = at(-daysAgo + t + 1, 9 + ((i + t) % 9), (i * 13 + t * 7) % 60);
    if (when.getTime() > now) break;
    const ch = ["WHATSAPP", "DM", "WHATSAPP", "CALL"][t % 4];
    const txt = ["WhatsApp · Respondeu — gostou da ideia de lançar", "Direct (Instagram) · Sem resposta", "WhatsApp · Interessado — pediu proposta", "Ligação · Respondeu"][t % 4];
    await sql`insert into activities (id, lead_id, user_id, type, content, created_at)
      values (${crypto.randomUUID()}, ${lead.id}, ${user.id}, ${ch}, ${txt}, ${when})`;
  }
  if (s.order > 0) {
    await sql`insert into activities (id, lead_id, user_id, type, content, created_at)
      values (${crypto.randomUUID()}, ${lead.id}, ${user.id}, 'STAGE', ${"Movido para “" + s.name + "”"}, ${stageChangedAt})`;
  }

  // tarefas
  if (s.type === "OPEN" && touches > 0 && i % 3 !== 2) {
    const due = i % 4 === 0 ? at(-1, 9) : i % 4 === 1 ? at(0, 14) : at(2 + (i % 3), 9);
    const title = s.order >= 5 ? "Cobrar retorno da proposta" : "Follow-up pelo WhatsApp";
    await sql`insert into tasks (id, lead_id, user_id, title, type, due_at) values (${crypto.randomUUID()}, ${lead.id}, ${user.id}, ${title}, 'FOLLOW_UP', ${due})`;
  }
  // calls
  if (s.automation === "CALL_SCHEDULED") {
    const when = i % 2 ? at(0, 14 + (i % 3), 0) : at(1 + (i % 3), 10 + (i % 4), 30);
    await sql`insert into calls (id, lead_id, user_id, type, scheduled_at, duration_min, meeting_url, status, created_at)
      values (${crypto.randomUUID()}, ${lead.id}, ${user.id}, 'DIAGNOSTICO', ${when}, 45, 'https://meet.google.com/abc-defg-hij', 'AGENDADA', ${at(-2, 10)})`;
  }
  if (s.automation === "CALL_DONE" || s.order >= 5 || s.type === "WON") {
    await sql`insert into calls (id, lead_id, user_id, type, scheduled_at, duration_min, status, outcome, created_at)
      values (${crypto.randomUUID()}, ${lead.id}, ${user.id}, 'DIAGNOSTICO', ${at(-3 - (i % 4), 11)}, 45, 'REALIZADA', 'Público bem definido; quer lançar no 1º trimestre.', ${at(-8, 10)})`;
  }
  if (s.order === 6) {
    await sql`insert into calls (id, lead_id, user_id, type, scheduled_at, duration_min, status, created_at)
      values (${crypto.randomUUID()}, ${lead.id}, ${user.id}, 'PROPOSTA', ${at(3, 16)}, 60, 'AGENDADA', ${at(-1, 10)})`;
  }
}
// uma call passada sem atualização, para testar o alerta
const pend = await sql`select l.id from leads l join stages s on s.id = l.stage_id where s.automation = 'CALL_SCHEDULED' and l.notes like ${TAG + "%"} limit 1`;
if (pend[0]) {
  await sql`insert into calls (id, lead_id, user_id, type, scheduled_at, duration_min, status, created_at)
    values (${crypto.randomUUID()}, ${pend[0].id}, ${user.id}, 'FOLLOW_UP', ${at(-1, 17)}, 30, 'AGENDADA', ${at(-3, 10)})`;
}

console.log(`✓ ${created} leads de demonstração criados`);
await sql.end();
