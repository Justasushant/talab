// Free tests: no API calls.
import assert from "node:assert/strict";
import test from "node:test";
import { quitlineStatus } from "../lib/quitline.ts";

const at = (ist: string) => quitlineStatus(new Date(`${ist}:00+05:30`), "hinglish");
test("quitline hours in IST", () => {
  // 28 Dec 2026 is a Monday
  assert.equal(at("2026-12-29T07:59").open, false);
  assert.match(at("2026-12-29T07:59").label, /aaj 8 AM/);
  assert.equal(at("2026-12-29T08:00").open, true);
  assert.equal(at("2026-12-29T19:59").open, true);
  assert.equal(at("2026-12-29T20:00").open, false);
  assert.match(at("2026-12-29T20:00").label, /Wednesday/);
  assert.equal(at("2026-12-28T12:00").open, false);
  assert.match(at("2026-12-28T12:00").label, /Tuesday/);
  assert.match(at("2026-12-28T03:00").label, /Tuesday/);
  assert.equal(at("2026-12-27T12:00").open, true);
  assert.match(at("2026-12-27T21:00").label, /Tuesday/);
});
