import { doublePrecision, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const roadReportsTable = pgTable("road_reports", {
  id: serial("id").primaryKey(),
  issueType: text("issue_type").notNull(),
  location: text("location").notNull(),
  latitude: doublePrecision("latitude").notNull(),
  longitude: doublePrecision("longitude").notNull(),
  severity: text("severity").notNull(),
  source: text("source").notNull().default("user-report"),
  supportingObservations: integer("supporting_observations").notNull().default(1),
  verificationStatus: text("verification_status").notNull().default("unverified"),
  maintenancePriority: text("maintenance_priority").notNull().default("normal"),
  maintenanceStatus: text("maintenance_status").notNull().default("reported"),
  reportedAt: timestamp("reported_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type RoadReport = typeof roadReportsTable.$inferSelect;
