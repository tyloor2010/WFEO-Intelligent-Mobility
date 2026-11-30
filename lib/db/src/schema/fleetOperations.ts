import { integer, jsonb, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export type StoredFleetRoute = {
  id: string;
  label: string;
  distanceKm: number;
  durationMinutes: number;
  estimatedFuelLiters: number;
  roadSuitability: string;
  restrictions: string[];
  score: number;
  explanation: string;
};

export const fleetOperationsTable = pgTable("fleet_operations", {
  id: serial("id").primaryKey(),
  vehicleId: integer("vehicle_id").notNull(),
  origin: text("origin").notNull(),
  destination: text("destination").notNull(),
  options: jsonb("options").$type<StoredFleetRoute[]>().notNull(),
  recommendedRouteId: text("recommended_route_id").notNull(),
  selectedRouteId: text("selected_route_id"),
  recommendedReason: text("recommended_reason").notNull(),
  assumptions: text("assumptions").notNull(),
  source: text("source").notNull().default("simulated"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type FleetOperation = typeof fleetOperationsTable.$inferSelect;
