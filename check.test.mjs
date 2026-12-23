import test from "node:test";
import assert from "node:assert/strict";
import { add } from "./check.mjs";
const at = (s) => new Date(s);
test("an outage opens once, closes, and days are counted", () => {
  let h = add(null, { a: { ok: true, ms: 5 } }, at("2026-12-23T10:00:00Z"));
  h = add(h, { a: { ok: false, why: "answered 500" } }, at("2026-12-23T10:05:00Z"));
  h = add(h, { a: { ok: false, why: "answered 500" } }, at("2026-12-23T10:10:00Z"));
  h = add(h, { a: { ok: true, ms: 7 } }, at("2026-12-23T10:15:00Z"));
  assert.deepEqual(h.checks.a.days, { "2026-12-23": [2, 4] });
  assert.deepEqual(h.checks.a.outages, [{ from: "2026-12-23T10:05:00.000Z", to: "2026-12-23T10:15:00.000Z", why: "answered 500" }]);
});
test("old days are dropped", () => {
  const h = add({ checks: { a: { days: { "2026-01-01": [1, 1] }, outages: [{ from: "2026-01-01T00:00:00Z", to: "2026-01-01T01:00:00Z" }] } } }, { a: { ok: true, ms: 1 } }, at("2026-12-23T10:00:00Z"));
  assert.deepEqual(Object.keys(h.checks.a.days), ["2026-12-23"]); assert.equal(h.checks.a.outages.length, 0);
});
