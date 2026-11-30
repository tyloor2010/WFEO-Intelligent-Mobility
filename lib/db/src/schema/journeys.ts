import { jsonb, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export type StoredJourneyOption = {
  id: string;
  label: string;
  mode: string;
  durationMinutes: number;
  distanceKm: number;
  costEstimate: number;
  emissionsKg: number;
  transfers: number;
  explanation: string;
  source?: string;
  distanceSource?: string;
  durationSource?: string;
  costSource?: string;
  emissionsSource?: string;
  transfersSource?: string;
  segments?: {
    mode: string;
    distanceKm: number;
    durationMinutes: number;
    costEstimate: number;
    emissionsFactorKgPerVehicleKm: number;
    occupancy: number;
    emissionsKg: number;
  }[];
};

export const journeysTable = pgTable("journeys", {
  id: serial("id").primaryKey(),
  origin: text("origin").notNull(),
  destination: text("destination").notNull(),
  preference: text("preference").notNull(),
  options: jsonb("options").$type<StoredJourneyOption[]>().notNull(),
  selectedRouteId: text("selected_route_id"),
  assumptions: text("assumptions").notNull(),
  source: text("source").notNull().default("simulated"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Journey = typeof journeysTable.$inferSelect;
