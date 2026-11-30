import { integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const driverSessionsTable = pgTable("driver_sessions", {
  id: serial("id").primaryKey(),
  label: text("label").notNull(),
  status: text("status").notNull().default("active"),
  eventCount: integer("event_count").notNull().default(0),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
  source: text("source").notNull().default("simulated"),
});

export type DriverSession = typeof driverSessionsTable.$inferSelect;
