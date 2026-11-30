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
  source?: string;
  distanceSource?: string;
  durationSource?: string;
  fuelSource?: string;
  roadSuitabilitySource?: string;
  nearbyContext?: {
    id: number;
    kind: "traffic" | "road-report";
    label: string;
    detail: string;
    source: "simulated" | "user-report";
    distanceMeters: number;
    influencesScore: boolean;
  }[];
  safetyAssessment?: {
    status: "scenario-compatible" | "rejected" | "unverified";
    source: "simulated" | "unavailable";
    roadWidthMeters: number | null;
    roadCondition: "good" | "fair" | "poor" | "unknown";
    residentialExposure: "low" | "moderate" | "high" | "unknown";
    hazardousCargoPermitted: boolean | null;
    explanation: string;
  };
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
