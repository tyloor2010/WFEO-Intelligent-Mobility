import { doublePrecision, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { driverSessionsTable } from "./driverSessions";

export const driverEventsTable = pgTable("driver_events", {
  id: serial("id").primaryKey(),
  eventType: text("event_type").notNull(),
  severity: text("severity").notNull(),
  location: text("location").notNull(),
  speedKph: doublePrecision("speed_kph"),
  sessionId: integer("session_id").references(() => driverSessionsTable.id, { onDelete: "set null" }),
  source: text("source").notNull().default("simulated"),
  occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
});

export type DriverEvent = typeof driverEventsTable.$inferSelect;
