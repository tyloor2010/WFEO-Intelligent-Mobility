import { doublePrecision, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const incidentsTable = pgTable("incidents", {
  id: serial("id").primaryKey(),
  eventType: text("event_type").notNull(),
  location: text("location").notNull(),
  latitude: doublePrecision("latitude").notNull(),
  longitude: doublePrecision("longitude").notNull(),
  severity: text("severity").notNull(),
  verificationStatus: text("verification_status").notNull().default("unverified"),
  status: text("status").notNull().default("new"),
  responseCategory: text("response_category").notNull(),
  recommendedResponse: text("recommended_response").notNull(),
  description: text("description").notNull(),
  source: text("source").notNull().default("simulated"),
  detectedAt: timestamp("detected_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type Incident = typeof incidentsTable.$inferSelect;
