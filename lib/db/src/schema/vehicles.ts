import { doublePrecision, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const vehiclesTable = pgTable("vehicles", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  vehicleType: text("vehicle_type").notNull(),
  cargoWeightKg: doublePrecision("cargo_weight_kg").notNull(),
  fuelLitersPer100Km: doublePrecision("fuel_liters_per_100_km").notNull(),
  source: text("source").notNull().default("user-added"),
  addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type Vehicle = typeof vehiclesTable.$inferSelect;
