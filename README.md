# Voz Ativa · CRM

Painel comercial da **Voz Ativa Negócios Digitais**: captação de leads, prospecção, calls, tarefas, pipeline por etapas e metas do plano — tudo num lugar só.

**Stack:** Next.js 15 (App Router) · React 19 · Tailwind CSS 4 · Drizzle ORM · PostgreSQL (Neon) · login próprio com JWT.

---

## O que tem no sistema

| Tela | Para que serve |
|---|---|
| **Painel** | KPIs (leads novos, calls da semana, fechados no mês, pipeline em aberto), agenda e tarefas de hoje, funil dos dois pipelines, metas do plano, origem dos leads e leads parados há 7+ dias. |
| **Pipeline** | Kanban com arrastar e soltar. Dois pipelines: **Projetos para Experts** e **Formação Autoral**. Ao arrastar para “Perdido”, pede o motivo. |
| **Leads** | Tabela com busca e filtros (oferta, etapa, status, origem, temperatura, responsável) e **exportação CSV** (abre no Excel). |
| **Ficha do lead** | Régua de etapas clicável, WhatsApp/ligar/e-mail/Instagram em 1 clique, histórico completo, registro de nota/WhatsApp/ligação/direct, calls e tarefas do lead. |
| **Prospecção** | Fila do dia: follow-ups vencidos, novos sem contato e leads sem próximo passo. “Registrar contato” conta o toque e já agenda o próximo follow-up. Modelos de mensagem abrem o WhatsApp com o texto pronto. |
| **Agenda** | Semana em grade (lista no celular). Clique num horário vazio para agendar. Alerta de calls que já passaram sem resultado. |
| **Tarefas** | Atrasadas, hoje, próximos 7 dias e concluídas. |
| **Configurações** | Renomear/reordenar/colorir etapas, automações, metas, equipe (acessos), link do formulário e webhook. |
| **/aplicacao** | Formulário público com a cara da Voz Ativa. O lead escolhe “Quero que vocês lancem comigo” (→ Projetos) ou “Quero aprender” (→ Formação). |

### Automações de etapa (já configuradas)

- Registrou o **1º contato** → lead vai para *Primeiro contato*
- **Agendou call** → *Diagnóstico agendado* / *Conversa agendada*
- Marcou call como **realizada** → *Diagnóstico realizado* / *Conversa realizada*
- Marcou **não compareceu** → cria tarefa “Remarcar call” para o dia seguinte
- Contato com resultado **Interessado** → temperatura vira *Quente*

O lead só avança (nunca volta) e leads ganhos/perdidos não são mexidos. Dá para mudar qual etapa recebe cada automação em **Configurações**.

### Metas (vêm do pitch deck)

- 8 projetos fechados com 1ª parcela até 31/03/2027
- 5 vagas vendidas na Turma 1 até 31/03/2027
- 10 vagas vendidas na Turma 2 até 30/06/2027

Uma meta conta os leads que chegaram à etapa de ganho dentro do período (filtrando pipeline e turma). Edite ou crie novas em Configurações → Metas.

---

## Subir na Vercel (passo a passo)

1. **Suba o código para o GitHub** (repositório privado):
   ```bash
   git init && git add . && git commit -m "CRM Voz Ativa"
   git branch -M main
   git remote add origin git@github.com:SEU-USUARIO/voz-ativa-crm.git
   git push -u origin main
   ```
2. Na Vercel: **Add New → Project** → importe o repositório. Não precisa mudar nada no build.
3. **Banco de dados:** no projeto, aba **Storage → Create Database → Neon (Postgres)** → conecte ao projeto.
   Isso cria sozinho as variáveis `DATABASE_URL` e `DATABASE_URL_UNPOOLED`.
   *(Prefere Supabase? Crie as duas variáveis manualmente com a connection string.)*
4. Em **Settings → Environment Variables**, adicione:
   - `AUTH_SECRET` → um texto longo e aleatório (gere com `openssl rand -base64 32`)
   - `LEADS_API_KEY` → outra chave longa (só necessária se for usar o webhook)
5. **Deploy** (ou *Redeploy* se o primeiro deploy rodou antes do banco existir). O build cria as tabelas automaticamente.
6. Abra o site → você cai em **Primeiro acesso**: crie a conta de administradora. Pipelines, etapas e metas já vêm prontos.
7. (Opcional) **Settings → Domains** → `crm.vozativa.com.br`.

Para dar acesso à equipe: **Configurações → Equipe → Adicionar pessoa**.

**Diagnóstico:** abra `https://SEU-DOMINIO/api/health`. A rota mostra quais variáveis existem (nunca os valores), qual delas está sendo usada e se o banco responde. O sistema aceita `DATABASE_URL`, `POSTGRES_URL`, `DATABASE_URL_UNPOOLED` (e variações com prefixo), na ordem que encontrar.

---

## Captação de leads

**Formulário público:** `https://SEU-DOMINIO/aplicacao`
Adicione `?origem=PALESTRA` (ou `INDICACAO`, `PARCEIRO`, `CONTEUDO`, `ANUNCIO`, `IMERSAO`…) e UTMs (`utm_source`, `utm_medium`, `utm_campaign`) para saber de onde veio cada lead.

**Webhook** (landing pages, Make, n8n, Zapier, Typeform…):

```bash
curl -X POST https://SEU-DOMINIO/api/leads \
  -H "Content-Type: application/json" \
  -H "x-api-key: SUA_LEADS_API_KEY" \
  -d '{"name":"Maria Souza","phone":"11999999999","email":"maria@email.com","expertise":"Nutricionista","source":"ANUNCIO","pipeline":"projetos","utm_campaign":"lancamento-jan"}'
```

Campos aceitos: `name` (obrigatório), `phone`/`whatsapp`, `email`, `instagram`, `expertise`, `source`, `pipeline` (`projetos` ou `formacao`), `notes`, `value`, `utm_source`, `utm_medium`, `utm_campaign`. Também aceita `application/x-www-form-urlencoded`.

---

## Rodar no computador

```bash
npm install
cp .env.example .env        # preencha com um Postgres (pode ser o mesmo da Neon)
npm run db:migrate          # cria as tabelas
npm run dev                 # http://localhost:3000
```

**Dados de demonstração** (depois de criar a conta em /setup):

```bash
npm run seed:demo                # cria 25 leads de exemplo com calls e tarefas
npm run seed:demo -- --limpar    # apaga só os leads de exemplo
```

> Os scripts `db:migrate` e `seed:demo` leem as variáveis do ambiente. Rode com `set -a && . ./.env && set +a && npm run ...` ou exporte as variáveis antes.

### Mudar o banco (novas colunas/tabelas)

1. Edite `src/db/schema.ts`
2. `npm run db:generate` → gera o SQL em `/drizzle`
3. Commit e push — o build da Vercel aplica a migration sozinho.

---

## Estrutura

```
src/
  app/
    (app)/            telas logadas: painel, pipeline, leads, prospeccao, agenda, tarefas, configuracoes
    aplicacao/        formulário público
    api/leads/        webhook de entrada de leads
    api/export/leads/ exportação CSV
    login/ setup/     acesso
  actions/            server actions (criar/mover lead, calls, tarefas, configurações)
  components/         UI (shell, modais, formulários)
  db/                 schema Drizzle + conexão
  lib/                regras (automação de etapas, fuso horário de São Paulo, filtros, metas)
drizzle/              migrations SQL
scripts/              migrate.mjs (roda no build) e seed-demo.mjs
```

O aviso `CompressionStream ... Edge Runtime` que aparece no build vem da biblioteca `jose` (parte de criptografia que o sistema não usa) e é inofensivo.

Todas as datas são exibidas e gravadas no fuso **America/Sao_Paulo**, mesmo com o servidor da Vercel em UTC.

Os modelos de mensagem do WhatsApp ficam em `src/lib/constants.ts` (`MESSAGE_TEMPLATES`). Edite o texto à vontade.
