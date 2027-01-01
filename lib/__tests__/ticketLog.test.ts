import assert from "node:assert/strict";
import { test } from "node:test";
import { logAction, logDevice, logPerson } from "../ticketLog.ts";

test("says why a link was blocked", () => {
  assert.equal(logAction({ kind: "DENIED", reason: "expired" }), "Blocked: link expired");
  assert.equal(logAction({ kind: "DENIED", reason: "new_reason" }), "Blocked: new_reason");
  assert.equal(logAction({ kind: "DOWNLOAD", reason: "owner_preview" }), "Ticket opened");
});

test("tells owner, customer and an unnamed link apart", () => {
  assert.equal(logPerson({ kind: "DOWNLOAD", actorName: "Hein", reason: "owner_preview" }), "Hein (owner)");
  assert.equal(logPerson({ kind: "VIEW_DETAIL", actorName: "May" }), "May");
  assert.equal(logPerson({ kind: "DOWNLOAD" }), "Not signed in");
  assert.equal(logPerson({ kind: "EMAIL_SENT", targetEmail: "a@b.co" }), "To a@b.co");
});

test("short device names", () => {
  assert.equal(logDevice("Mozilla/5.0 (Macintosh; Intel Mac OS X) Chrome/140 Safari/537.36"), "Mac, Chrome");
  assert.equal(logDevice("Mozilla/5.0 (iPhone; CPU iPhone OS 18) Version/18 Safari/604"), "iPhone, Safari");
  assert.equal(logDevice(null), "—");
});
