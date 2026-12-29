// Free tests: no API calls. Checks that the guard refuses before anything is sent.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer, type Socket } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { BudgetError, requireCalls, reserveCall, turnLimit, withinRate } from "../lib/budget.ts";

const dir = mkdtempSync(join(tmpdir(), "talab-"));
const env = (over: Record<string, string | undefined>) => {
  for (const k of ["PAID_CALLS_ENABLED", "SARVAM_API_KEY", "SARVAM_CALL_LIMIT", "SESSION_TURN_LIMIT", "SARVAM_CALL_LOG", "GEMINI_API_KEY", "GEMINI_CALL_LIMIT", "GEMINI_CALL_LOG", "VERCEL", "KV_REST_API_URL", "KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "REDIS_URL", "RATE_LIMIT_PER_MINUTE"]) delete process.env[k];
  Object.assign(process.env, { PAID_CALLS_ENABLED: "true", SARVAM_API_KEY: "test", SARVAM_CALL_LOG: join(dir, "new", "calls.log"), ...over });
};
const refused = (reason: string) => (e: unknown) => e instanceof BudgetError && e.reason === reason;

test("off unless PAID_CALLS_ENABLED is exactly true", async () => {
  for (const v of ["", "false", "TRUE", "1"]) {
    env({ PAID_CALLS_ENABLED: v });
    await assert.rejects(reserveCall("stt"), refused("disabled"));
  }
  env({ SARVAM_API_KEY: "" });
  await assert.rejects(reserveCall("stt"), refused("no_key"));
});

test("limit of 3 allows one voice turn, creates the folder, and survives a restart", async () => {
  env({ SARVAM_CALL_LIMIT: "3" });
  await requireCalls(3);
  for (const k of ["stt", "llm", "tts"] as const) await reserveCall(k);
  await assert.rejects(reserveCall("stt"), refused("budget"));
  assert.equal(readFileSync(process.env.SARVAM_CALL_LOG!, "utf8").trim().split("\n").length, 3); // on disk, so a restart sees it
});

test("unlimited conversations and Sarvam calls still count usage", async () => {
  const log = join(dir, "unlimited.log");
  writeFileSync(log, "stt\n".repeat(3000));
  env({ SARVAM_CALL_LIMIT: "unlimited", SESSION_TURN_LIMIT: "unlimited", SARVAM_CALL_LOG: log });
  assert.equal(turnLimit(), null);
  await requireCalls(3);
  await reserveCall("stt");
  assert.equal(readFileSync(log, "utf8").trim().split("\n").length, 3001);
  env({ SARVAM_CALL_LIMIT: "0", SESSION_TURN_LIMIT: "0" });
  assert.equal(turnLimit(), 0);
  await assert.rejects(requireCalls(3), refused("budget"));
});

test("a turn that could not finish is refused before it starts", async () => {
  const log = join(dir, "partial.log");
  writeFileSync(log, "a\n");
  env({ SARVAM_CALL_LIMIT: "3", SARVAM_CALL_LOG: log });
  await assert.rejects(requireCalls(3), refused("budget"));
  await requireCalls(2);
});

test("parallel calls cannot pass the limit", async () => {
  env({ SARVAM_CALL_LIMIT: "3", SARVAM_CALL_LOG: join(dir, "parallel.log") });
  const r = await Promise.allSettled(Array.from({ length: 10 }, () => reserveCall("tts")));
  assert.equal(r.filter((x) => x.status === "fulfilled").length, 3);
});

test("fails closed: bad limit, unwritable log, Vercel without a store, store down", async () => {
  env({ SARVAM_CALL_LIMIT: "lots" });
  await assert.rejects(reserveCall("stt"), refused("budget"));
  env({ SARVAM_CALL_LOG: dir }); // a folder, not a file
  await assert.rejects(reserveCall("stt"), refused("store_error"));
  env({ VERCEL: "1" });
  await assert.rejects(reserveCall("stt"), refused("no_shared_store"));
  env({ VERCEL: "1", KV_REST_API_URL: "http://127.0.0.1:9", KV_REST_API_TOKEN: "x" });
  await assert.rejects(reserveCall("stt"), refused("store_error"));
});

test("rate limit is per visitor", async () => {
  env({ RATE_LIMIT_PER_MINUTE: "2", TRUST_PROXY: "true" });
  const from = (ip: string) => new Request("http://x", { headers: { "x-forwarded-for": ip } });
  assert.deepEqual([await withinRate(from("1")), await withinRate(from("1")), await withinRate(from("1")), await withinRate(from("2"))], [true, true, false, true]);
  delete process.env.TRUST_PROXY; // nobody checks the header here, so a new address must not mean a new allowance
  assert.deepEqual([await withinRate(from("3")), await withinRate(from("4")), await withinRate(from("5"))], [true, true, false]);
});

/** A small Redis: a password, numbers, and answers that arrive in two pieces. */
async function ownServer() {
  const data = new Map<string, number>();
  const seen: string[] = [];
  const sockets = new Set<Socket>();
  const server = createServer((s) => {
    sockets.add(s);
    let ok = false;
    s.on("error", () => {});
    s.on("data", (d) => {
      let answer = "";
      for (const m of d.toString().matchAll(/\*\d+\r\n((?:\$\d+\r\n[^\r\n]*\r\n)+)/g)) {
        const [cmd, key, extra] = [...m[1].matchAll(/\$\d+\r\n([^\r\n]*)\r\n/g)].map((x) => x[1]);
        seen.push(cmd);
        if (cmd === "AUTH") {
          ok = key === "talab" && extra === "p@ss/word";
          answer += ok ? "+OK\r\n" : "-WRONGPASS no\r\n";
        } else if (!ok) answer += "-NOAUTH no\r\n";
        else if (cmd === "SELECT") answer += key === "2" ? "+OK\r\n" : "-ERR DB index is out of range\r\n";
        else if (cmd === "GET") answer += data.has(key) ? `$${String(data.get(key)).length}\r\n${data.get(key)}\r\n` : "$-1\r\n";
        else if (cmd === "EXPIRE") answer += ":1\r\n";
        else {
          data.set(key, (data.get(key) ?? 0) + (cmd === "INCR" ? 1 : -1));
          answer += `:${data.get(key)}\r\n`;
        }
      }
      s.write(answer.slice(0, 3));
      setTimeout(() => s.write(answer.slice(3)), 5);
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address() as { port: number };
  const cut = () => sockets.forEach((s) => s.destroy());
  return { data, seen, cut, url: (pass: string, db = 2) => `redis://talab:${pass}@127.0.0.1:${port}/${db}`, close: () => { cut(); server.close(); } };
}
test("a Redis server of your own: counts, keeps the limit, and is reached again after it was cut off", async () => {
  const r = await ownServer();
  try {
    env({ VERCEL: "1", REDIS_URL: r.url("p%40ss%2Fword"), SARVAM_CALL_LIMIT: "3", RATE_LIMIT_PER_MINUTE: "2" });
    await requireCalls(3);
    const all = await Promise.allSettled(Array.from({ length: 8 }, () => reserveCall("tts")));
    assert.equal(all.filter((x) => x.status === "fulfilled").length, 3);
    assert.equal(r.data.get("talab:paid-calls"), 3);
    assert.equal(r.seen.filter((x) => x === "AUTH").length, 1, "one connection for all of it");
    const from = new Request("http://x", { headers: { "x-forwarded-for": "1.2.3.4" } });
    assert.deepEqual([await withinRate(from), await withinRate(from), await withinRate(from)], [true, true, false]);
    r.cut();
    await new Promise((x) => setTimeout(x, 30));
    await assert.rejects(reserveCall("stt"), refused("budget"));
    assert.equal(r.seen.filter((x) => x === "AUTH").length, 2);
  } finally {
    r.close();
  }
});
test("a Redis server of your own fails closed: wrong password, database or address, not running", async () => {
  const r = await ownServer();
  try {
    for (const url of [r.url("wrong"), r.url("p%40ss%2Fword", 99), "https://example.com", "redis://127.0.0.1:9", "nonsense"]) {
      env({ VERCEL: "1", REDIS_URL: url });
      await assert.rejects(reserveCall("stt"), refused("store_error"), url);
    }
  } finally {
    r.close();
  }
});

test("search has its own allowance and its own key", async () => {
  env({ SARVAM_CALL_LIMIT: "0", GEMINI_CALL_LOG: join(dir, "gemini.log"), GEMINI_CALL_LIMIT: "1" });
  await assert.rejects(reserveCall("search"), refused("no_key"));
  process.env.GEMINI_API_KEY = "test";
  await reserveCall("search");
  await assert.rejects(reserveCall("search"), refused("budget"));
  await assert.rejects(reserveCall("llm"), refused("budget"));
});
