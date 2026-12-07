import { relations } from "drizzle-orm";
import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const users = pgTable("users", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("MEMBER"), // ADMIN | MEMBER
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

export const pipelines = pgTable("pipelines", {
  id: id(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  order: integer("order").notNull().default(0),
});

export const stages = pgTable(
  "stages",
  {
    id: id(),
    pipelineId: text("pipeline_id")
      .notNull()
      .references(() => pipelines.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    order: integer("order").notNull(),
    color: text("color").notNull().default("#8A8172"),
    type: text("type").notNull().default("OPEN"), // OPEN | WON | LOST
    automation: text("automation"), // CONTACTED | CALL_SCHEDULED | CALL_DONE
  },
  (t) => [index("stages_pipeline_idx").on(t.pipelineId, t.order)],
);

export const leads = pgTable(
  "leads",
  {
    id: id(),
    name: text("name").notNull(),
    email: text("email"),
    phone: text("phone"),
    instagram: text("instagram"),
    expertise: text("expertise"),
    experience: text("experience"),
    city: text("city"),
    source: text("source").notNull().default("PROSPECCAO"),
    temperature: text("temperature").notNull().default("MORNO"),
    value: doublePrecision("value"),
    cohort: text("cohort"),
    notes: text("notes"),
    lostReason: text("lost_reason"),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    touches: integer("touches").notNull().default(0),
    lastContactAt: timestamp("last_contact_at", { withTimezone: true }),
    stageChangedAt: timestamp("stage_changed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    wonAt: timestamp("won_at", { withTimezone: true }),
    lostAt: timestamp("lost_at", { withTimezone: true }),
    pipelineId: text("pipeline_id")
      .notNull()
      .references(() => pipelines.id),
    stageId: text("stage_id")
      .notNull()
      .references(() => stages.id),
    ownerId: text("owner_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("leads_stage_idx").on(t.pipelineId, t.stageId),
    index("leads_created_idx").on(t.createdAt),
    index("leads_won_idx").on(t.wonAt),
  ],
);

export const activities = pgTable(
  "activities",
  {
    id: id(),
    leadId: text("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    // NOTE | CALL | WHATSAPP | EMAIL | DM | MEETING | STAGE | CREATED | TASK
    type: text("type").notNull(),
    content: text("content").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("activities_lead_idx").on(t.leadId, t.createdAt)],
);

export const tasks = pgTable(
  "tasks",
  {
    id: id(),
    leadId: text("lead_id").references(() => leads.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    type: text("type").notNull().default("FOLLOW_UP"),
    dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
    done: boolean("done").notNull().default(false),
    doneAt: timestamp("done_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("tasks_due_idx").on(t.done, t.dueAt)],
);

export const calls = pgTable(
  "calls",
  {
    id: id(),
    leadId: text("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    type: text("type").notNull().default("DIAGNOSTICO"),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull(),
    durationMin: integer("duration_min").notNull().default(45),
    meetingUrl: text("meeting_url"),
    status: text("status").notNull().default("AGENDADA"), // AGENDADA | REALIZADA | NO_SHOW | CANCELADA
    outcome: text("outcome"),
    createdAt: createdAt(),
  },
  (t) => [index("calls_scheduled_idx").on(t.scheduledAt)],
);

export const goals = pgTable("goals", {
  id: id(),
  title: text("title").notNull(),
  metric: text("metric").notNull().default("WON_COUNT"), // WON_COUNT | WON_VALUE
  target: doublePrecision("target").notNull(),
  pipelineId: text("pipeline_id").references(() => pipelines.id, {
    onDelete: "set null",
  }),
  cohort: text("cohort"),
  startDate: timestamp("start_date", { withTimezone: true }).notNull(),
  endDate: timestamp("end_date", { withTimezone: true }).notNull(),
  order: integer("order").notNull().default(0),
  createdAt: createdAt(),
});

/* ---------- relações (para db.query) ---------- */

export const usersRelations = relations(users, ({ many }) => ({
  leads: many(leads),
}));

export const pipelinesRelations = relations(pipelines, ({ many }) => ({
  stages: many(stages),
  leads: many(leads),
}));

export const stagesRelations = relations(stages, ({ one, many }) => ({
  pipeline: one(pipelines, {
    fields: [stages.pipelineId],
    references: [pipelines.id],
  }),
  leads: many(leads),
}));

export const leadsRelations = relations(leads, ({ one, many }) => ({
  pipeline: one(pipelines, {
    fields: [leads.pipelineId],
    references: [pipelines.id],
  }),
  stage: one(stages, { fields: [leads.stageId], references: [stages.id] }),
  owner: one(users, { fields: [leads.ownerId], references: [users.id] }),
  activities: many(activities),
  tasks: many(tasks),
  calls: many(calls),
}));

export const activitiesRelations = relations(activities, ({ one }) => ({
  lead: one(leads, { fields: [activities.leadId], references: [leads.id] }),
  user: one(users, { fields: [activities.userId], references: [users.id] }),
}));

export const tasksRelations = relations(tasks, ({ one }) => ({
  lead: one(leads, { fields: [tasks.leadId], references: [leads.id] }),
  user: one(users, { fields: [tasks.userId], references: [users.id] }),
}));

export const callsRelations = relations(calls, ({ one }) => ({
  lead: one(leads, { fields: [calls.leadId], references: [leads.id] }),
  user: one(users, { fields: [calls.userId], references: [users.id] }),
}));

export const goalsRelations = relations(goals, ({ one }) => ({
  pipeline: one(pipelines, {
    fields: [goals.pipelineId],
    references: [pipelines.id],
  }),
}));

export type Lead = typeof leads.$inferSelect;
export type Stage = typeof stages.$inferSelect;
export type Pipeline = typeof pipelines.$inferSelect;
export type Task = typeof tasks.$inferSelect;
export type Call = typeof calls.$inferSelect;
export type Activity = typeof activities.$inferSelect;
export type Goal = typeof goals.$inferSelect;
export type User = typeof users.$inferSelect;
