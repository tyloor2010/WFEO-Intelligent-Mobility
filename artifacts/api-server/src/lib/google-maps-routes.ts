import { ConnectorsClient } from "@replit/connectors-sdk";

export type GoogleTravelMode = "DRIVE" | "TRANSIT" | "WALK" | "BICYCLE";

export interface GoogleRouteResult {
  distanceKm: number;
  durationMinutes: number;
  encodedPolyline: string;
}

export interface GoogleRoutesSession {
  available: boolean;
  unavailableReason?: "not-connected" | "ambiguous-connection" | "provider-error";
  computeRoutes: (
    origin: string,
    destination: string,
    mode: GoogleTravelMode,
    alternatives?: boolean,
  ) => Promise<GoogleRouteResult[]>;
}

const CONNECTOR_NAME = "google-maps";
const ROUTES_PATH = "/directions/v2:computeRoutes";
const FIELD_MASK =
  "routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline";
const REQUEST_TIMEOUT_MS = 8_000;

type GoogleRoutesResponse = {
  routes?: Array<{
    distanceMeters?: number;
    duration?: string;
    polyline?: { encodedPolyline?: string };
  }>;
};

function durationMinutes(value: string | undefined): number | null {
  if (!value) return null;
  const seconds = Number.parseFloat(value.replace(/s$/, ""));
  return Number.isFinite(seconds) && seconds > 0
    ? Math.ceil(seconds / 60)
    : null;
}

function parseRoutes(body: GoogleRoutesResponse): GoogleRouteResult[] {
  if (!Array.isArray(body.routes)) return [];
  return body.routes.flatMap((route) => {
    const km =
      typeof route.distanceMeters === "number"
        ? route.distanceMeters / 1000
        : Number.NaN;
    const minutes = durationMinutes(route.duration);
    const encodedPolyline = route.polyline?.encodedPolyline;
    if (
      !Number.isFinite(km) ||
      km <= 0 ||
      minutes === null ||
      !encodedPolyline
    ) {
      return [];
    }
    return [{ distanceKm: km, durationMinutes: minutes, encodedPolyline }];
  });
}

export async function createGoogleRoutesSession(): Promise<GoogleRoutesSession> {
  try {
    const connectors = new ConnectorsClient();
    const connections = await connectors.listConnections({
      connector_names: CONNECTOR_NAME,
      refresh_policy: "none",
    });
    if (connections.length === 0) {
      return { available: false, unavailableReason: "not-connected", computeRoutes: async () => [] };
    }
    if (connections.length !== 1) {
      return {
        available: false,
        unavailableReason: "ambiguous-connection",
        computeRoutes: async () => [],
      };
    }

    const connection = connections[0]!;
    return {
      available: true,
      computeRoutes: async (origin, destination, mode, alternatives = false) => {
        const request: Record<string, unknown> = {
          origin: { address: origin.trim() },
          destination: { address: destination.trim() },
          travelMode: mode,
          computeAlternativeRoutes: alternatives,
          units: "METRIC",
        };
        if (mode === "DRIVE") {
          request.routingPreference = "TRAFFIC_AWARE";
        }

        try {
          const response = await connectors.proxy(
            connection.connector_name,
            ROUTES_PATH,
            {
              connectionId: connection.id,
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "X-Goog-FieldMask": FIELD_MASK,
              },
              body: request,
              signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
            },
          );
          if (!response.ok) return [];
          const body = (await response.json()) as GoogleRoutesResponse;
          return parseRoutes(body);
        } catch {
          return [];
        }
      },
    };
  } catch {
    return {
      available: false,
      unavailableReason: "provider-error",
      computeRoutes: async () => [],
    };
  }
}
