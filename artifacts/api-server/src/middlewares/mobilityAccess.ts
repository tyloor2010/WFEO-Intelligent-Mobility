import { getAuth } from "@clerk/express";
import type { Request, RequestHandler } from "express";

const WRITE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const WRITE_LIMIT = 30;
const WRITE_WINDOW_MS = 60_000;
const writeBuckets = new Map<string, { count: number; resetAt: number }>();

export const MOBILITY_RETENTION_BOUNDARIES = Object.freeze({
  demonstrationRecords: "retained-until-manually-removed",
  operationalRecords: "not-supported",
  auditMetadata: "workspace-log-retention",
});

export function isAuthorizedOperationsUser(userId: string, configuredIds: string): boolean {
  return new Set(configuredIds.split(",").map((id) => id.trim()).filter(Boolean)).has(userId);
}

export function authorizeDemoWrite(method: string, userId: string | null | undefined, sameOrigin: boolean) {
  if (!WRITE_METHODS.has(method)) return { allowed: true as const };
  if (!userId) return { allowed: false as const, status: 401, error: "Sign in is required to create or change demonstration records" };
  if (!sameOrigin) return { allowed: false as const, status: 403, error: "Mobility changes must come from the application origin" };
  return { allowed: true as const };
}

export function createAuditSummary(input: {
  actorId: string;
  action: string;
  recordType: string;
  recordId?: string | number;
  changedFields: string[];
  statusCode: number;
  result: "succeeded" | "rejected" | "failed";
}) {
  return {
    actorId: input.actorId,
    action: input.action,
    recordType: input.recordType,
    recordId: input.recordId,
    changedFields: [...input.changedFields].sort(),
    statusCode: input.statusCode,
    result: input.result,
  };
}

function isSameOriginWrite(req: Request): boolean {
  const origin = req.get("origin");
  if (!origin) return false;

  try {
    const originUrl = new URL(origin);
    const configuredOrigin = process.env.CORS_ORIGIN?.trim();
    if (configuredOrigin && originUrl.origin === new URL(configuredOrigin).origin) return true;

    const forwardedHost = req.get("x-forwarded-host")?.split(",")[0]?.trim();
    const requestHost = forwardedHost || req.get("host");
    return Boolean(requestHost && originUrl.host.toLowerCase() === requestHost.toLowerCase());
  } catch {
    return false;
  }
}

function checkWriteLimit(key: string, now = Date.now()): { allowed: boolean; retryAfterSeconds: number } {
  for (const [bucketKey, bucket] of writeBuckets) {
    if (bucket.resetAt <= now) writeBuckets.delete(bucketKey);
  }
  const current = writeBuckets.get(key);
  if (!current || current.resetAt <= now) {
    if (writeBuckets.size >= 10_000) {
      const oldestKey = writeBuckets.keys().next().value;
      if (oldestKey) writeBuckets.delete(oldestKey);
    }
    writeBuckets.set(key, { count: 1, resetAt: now + WRITE_WINDOW_MS });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (current.count >= WRITE_LIMIT) {
    return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)) };
  }
  current.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

export const requireSignedInDemoWrite: RequestHandler = (req, res, next) => {
  if (!WRITE_METHODS.has(req.method)) {
    next();
    return;
  }
  const userId = getAuth(req).userId;
  const access = authorizeDemoWrite(req.method, userId, isSameOriginWrite(req));
  if (!access.allowed && access.status === 401) {
    req.log.warn({ method: req.method, path: req.path }, "Unauthenticated mobility write blocked");
    res.status(access.status).json({ error: access.error });
    return;
  }
  if (!access.allowed) {
    req.log.warn({ actorId: userId, method: req.method, path: req.path }, "Cross-origin mobility write blocked");
    res.status(access.status).json({ error: access.error });
    return;
  }
  const limit = checkWriteLimit(userId ?? "unknown");
  if (!limit.allowed) {
    res.setHeader("Retry-After", String(limit.retryAfterSeconds));
    req.log.warn({ actorId: userId, method: req.method, path: req.path }, "Mobility write rate limit reached");
    res.status(429).json({ error: "Too many changes; try again shortly" });
    return;
  }
  next();
};

/**
 * Attach to every route that can write operational (non-demo) records.
 * The allowlist is server configuration, never a client-supplied role.
 */
export const requireOperationsRole: RequestHandler = (req, res, next) => {
  const userId = getAuth(req).userId;
  if (!userId) {
    res.status(401).json({ error: "Sign in is required" });
    return;
  }
  if (!isAuthorizedOperationsUser(userId, process.env.MOBILITY_OPERATIONS_USER_IDS ?? "")) {
    req.log.warn({ actorId: userId, method: req.method, path: req.path }, "Unauthorized operational mobility access blocked");
    res.status(403).json({ error: "An authorized mobility operator role is required" });
    return;
  }
  next();
};

export const auditMobilityWrite: RequestHandler = (req, res, next) => {
  if (!WRITE_METHODS.has(req.method)) {
    next();
    return;
  }
  const actorId = getAuth(req).userId;
  const recordType = req.path.split("/").filter(Boolean)[0] ?? "unknown";
  let recordId: string | number | undefined;
  const sendJson = res.json.bind(res);
  res.json = ((body: unknown) => {
    if (body && typeof body === "object" && "id" in body) {
      const id = (body as { id?: unknown }).id;
      if (typeof id === "string" || typeof id === "number") recordId = id;
    }
    return sendJson(body);
  }) as typeof res.json;
  res.on("finish", () => {
    const result = res.statusCode >= 200 && res.statusCode < 300
      ? "succeeded"
      : res.statusCode < 500 ? "rejected" : "failed";
    req.log.info(createAuditSummary({
      actorId: actorId ?? "unknown",
      action: req.method,
      recordType,
      recordId,
      changedFields: Object.keys(req.body ?? {}),
      statusCode: res.statusCode,
      result,
    }), "Mobility demonstration write audited");
  });
  next();
};

export const accessControlTestHelpers = { checkWriteLimit, isSameOriginWrite };
