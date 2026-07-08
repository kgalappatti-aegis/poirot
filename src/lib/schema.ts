import { pgTable, uuid, text, jsonb, timestamp, integer } from "drizzle-orm/pg-core";
import {
  BriefData,
  CompanyInput,
  DiscoveredCandidate,
  FocusAreaId,
  IcpCriteria,
  IcpPersonaId,
  IcpSnapshot,
  ProspectData,
  ProspectRunMode,
  ProspectTier,
  RawSignal,
} from "./types";

export const briefs = pgTable("briefs", {
  id: uuid("id").primaryKey().defaultRandom(),
  companyName: text("company_name").notNull(),
  companyUrl: text("company_url").notNull(),
  focusAreaIds: jsonb("focus_area_ids").$type<FocusAreaId[]>().notNull(),
  customSignals: text("custom_signals"),
  rawSignals: jsonb("raw_signals").$type<RawSignal[]>().notNull(),
  data: jsonb("data").$type<BriefData>().notNull(),
  connectorsUsed: jsonb("connectors_used").$type<string[]>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type BriefRow = typeof briefs.$inferSelect;

export const icpProfiles = pgTable("icp_profiles", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description"),
  criteria: jsonb("criteria").$type<IcpCriteria>().notNull(),
  triggerSignals: jsonb("trigger_signals").$type<string[]>().notNull(),
  disqualifiers: jsonb("disqualifiers").$type<string[]>().notNull(),
  targetPersonas: jsonb("target_personas").$type<IcpPersonaId[]>().notNull(),
  excludeCompanies: jsonb("exclude_companies").$type<string[]>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const prospectRuns = pgTable("prospect_runs", {
  id: uuid("id").primaryKey().defaultRandom(),
  icpProfileId: uuid("icp_profile_id").references(() => icpProfiles.id, { onDelete: "set null" }),
  icpSnapshot: jsonb("icp_snapshot").$type<IcpSnapshot>().notNull(),
  mode: text("mode").$type<ProspectRunMode>().notNull(),
  inputCompanies: jsonb("input_companies").$type<CompanyInput[]>(),
  exclusions: jsonb("exclusions").$type<string[]>(),
  discoveredCandidates: jsonb("discovered_candidates").$type<DiscoveredCandidate[]>(),
  errors: jsonb("errors").$type<Array<{ companyName: string; message: string }>>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const prospects = pgTable("prospects", {
  id: uuid("id").primaryKey().defaultRandom(),
  runId: uuid("run_id")
    .references(() => prospectRuns.id, { onDelete: "cascade" })
    .notNull(),
  icpProfileId: uuid("icp_profile_id").references(() => icpProfiles.id, { onDelete: "set null" }),
  companyName: text("company_name").notNull(),
  companyUrl: text("company_url"),
  score: integer("score").notNull(),
  tier: text("tier").$type<ProspectTier>().notNull(),
  data: jsonb("data").$type<ProspectData>().notNull(),
  briefId: uuid("brief_id").references(() => briefs.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type IcpProfileRow = typeof icpProfiles.$inferSelect;
export type ProspectRunRow = typeof prospectRuns.$inferSelect;
export type ProspectRow = typeof prospects.$inferSelect;
