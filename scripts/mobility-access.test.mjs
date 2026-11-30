import assert from "node:assert/strict";
import test from "node:test";
import {
  accessControlTestHelpers,
  authorizeDemoWrite,
  createAuditSummary,
  isAuthorizedOperationsUser,
  MOBILITY_RETENTION_BOUNDARIES,
} from "../artifacts/api-server/src/middlewares/mobilityAccess.ts";

test("signed-in users have a bounded write allowance per minute", () => {
  const user = `test-user-${Date.now()}`;
  for (let index = 0; index < 30; index += 1) {
    assert.equal(accessControlTestHelpers.checkWriteLimit(user, 1_000).allowed, true);
  }
  const blocked = accessControlTestHelpers.checkWriteLimit(user, 1_000);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.retryAfterSeconds, 60);
  assert.equal(accessControlTestHelpers.checkWriteLimit(user, 61_000).allowed, true);
});

test("write origin must match the app host or configured origin", () => {
  const request = (origin, host = "mobility.example") => ({
    get: (header) => header === "origin" ? origin : header === "host" ? host : undefined,
  });
  assert.equal(accessControlTestHelpers.isSameOriginWrite(request("https://mobility.example")), true);
  assert.equal(accessControlTestHelpers.isSameOriginWrite(request("https://attacker.example")), false);
  assert.equal(accessControlTestHelpers.isSameOriginWrite(request(undefined)), false);
});

test("public reads remain open while anonymous writes are rejected", () => {
  assert.deepEqual(authorizeDemoWrite("GET", null, false), { allowed: true });
  assert.deepEqual(authorizeDemoWrite("POST", null, true), {
    allowed: false,
    status: 401,
    error: "Sign in is required to create or change demonstration records",
  });
  assert.deepEqual(authorizeDemoWrite("PATCH", "user_example", false), {
    allowed: false,
    status: 403,
    error: "Mobility changes must come from the application origin",
  });
  assert.deepEqual(authorizeDemoWrite("PATCH", "user_example", true), { allowed: true });
});

test("operational access requires an exact server-configured user ID", () => {
  assert.equal(isAuthorizedOperationsUser("user_operator", "user_operator, user_admin"), true);
  assert.equal(isAuthorizedOperationsUser("user_random", "user_operator, user_admin"), false);
  assert.equal(isAuthorizedOperationsUser("user_operator", ""), false);
});

test("audit summaries preserve event metadata but never include submitted values", () => {
  const event = createAuditSummary({
    actorId: "user_example",
    action: "PATCH",
    recordType: "incidents",
    recordId: 42,
    changedFields: ["status", "description"],
    statusCode: 200,
    result: "succeeded",
  });
  assert.deepEqual(event.changedFields, ["description", "status"]);
  assert.equal(JSON.stringify(event).includes("private incident description"), false);
  assert.equal(JSON.stringify(event).includes("user_example"), true);
});

test("retention boundaries keep live operational records unsupported", () => {
  assert.deepEqual(MOBILITY_RETENTION_BOUNDARIES, {
    demonstrationRecords: "retained-until-manually-removed",
    operationalRecords: "not-supported",
    auditMetadata: "workspace-log-retention",
  });
});
