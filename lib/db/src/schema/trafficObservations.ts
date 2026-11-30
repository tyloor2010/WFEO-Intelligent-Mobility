import { pgTable, serial, text, timestamp, integer, doublePrecision } from "drizzle-orm/pg-core";

export const trafficObservationsTable = pgTable("traffic_observations", {
  id: serial("id").primaryKey(),
  intersection: text("intersection").notNull(),
  latitude: doublePrecision("latitude").notNull(),
  longitude: doublePrecision("longitude").notNull(),
  density: text("density").notNull(),
  vehiclesPerMinute: integer("vehicles_per_minute").notNull(),
  suggestedGreenSeconds: integer("suggested_green_seconds").notNull(),
  recommendation: text("recommendation").notNull(),
  source: text("source").notNull().default("simulated"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type TrafficObservation = typeof trafficObservationsTable.$inferSelect;
