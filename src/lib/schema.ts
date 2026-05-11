import { pgTable, uuid, text, jsonb, timestamp } from "drizzle-orm/pg-core";
import { BriefData, FocusAreaId, RawSignal } from "./types";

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
