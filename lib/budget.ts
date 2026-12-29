// Every paid call, to Sarvam or to Gemini, must pass reserveCall() first. It fails closed: if the count cannot be
// stored, the call is refused.
//
// Local: an append-only file (SARVAM_CALL_LOG) that survives restarts.
// Hosted: a Redis store shared by all instances, Upstash (REST) or a server of your own (REDIS_URL). A serverless file or memory counter is not
// a real cap, so on Vercel paid calls stay off until that store is configured.
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import { ownRedis } from "./redis.ts";

export type Refusal = "disabled" | "no_key" | "no_shared_store" | "budget" | "store_error";
export class BudgetError extends Error {
  reason: Refusal;
  constructor(reason: Refusal) {
    super(reason);
    this.name = "BudgetError";
    this.reason = reason;
  }
}

const count = (name: string, fallback: number) => {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") return fallback;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 ? n : 0; // a typo must not mean "unlimited"
};
// Unlimited is opt-in. Keep counting calls so a later cap still includes this usage.
export const callLimit = () => process.env.SARVAM_CALL_LIMIT?.trim() === "unlimited"
  ? Infinity : count("SARVAM_CALL_LIMIT", 30);
export const turnLimit = () => process.env.SESSION_TURN_LIMIT?.trim() === "unlimited"
  ? null : count("SESSION_TURN_LIMIT", 30);
const rateLimit = () => count("RATE_LIMIT_PER_MINUTE", 15);

/** Two separate allowances: using up one never spends the other. */
type Purse = { key: string; file: () => string; limit: () => number };
const SARVAM: Purse = { key: "talab:paid-calls", file: () => process.env.SARVAM_CALL_LOG || "out/calls.log", limit: callLimit };
const GEMINI: Purse = { key: "talab:gemini-calls", file: () => process.env.GEMINI_CALL_LOG || "out/gemini-calls.log", limit: () => count("GEMINI_CALL_LIMIT", 10) };
const purseOf = (kind: Kind) => (kind === "search" ? GEMINI : SARVAM);
type Kind = "stt" | "llm" | "tts" | "search";

function store() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) return { url, token };
  const own = process.env.REDIS_URL?.trim();
  return own ? { url: own, token: null } : null;
}

async function redis(...command: string[]): Promise<number> {
  const { url, token } = store()!;
  try {
    if (token === null) {
      const n = await ownRedis(url, command);
      if (!Number.isFinite(n)) throw new Error();
      return n;
    }
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(command),
      signal: AbortSignal.timeout(3000),
      cache: "no-store",
    });
    const n = Number((await res.json()).result ?? 0);
    if (!res.ok || !Number.isFinite(n)) throw new Error();
    return n;
  } catch {
    throw new BudgetError("store_error");
  }
}
function fileCount(purse: Purse) {
  try {
    const file = purse.file();
    return existsSync(/* turbopackIgnore: true */ file) ? readFileSync(/* turbopackIgnore: true */ file, "utf8").split("\n").filter(Boolean).length : 0;
  } catch {
    throw new BudgetError("store_error");
  }
}

function assertEnabled(purse: Purse) {
  if (process.env.PAID_CALLS_ENABLED !== "true") throw new BudgetError("disabled");
  if (!(purse === GEMINI ? process.env.GEMINI_API_KEY : process.env.SARVAM_API_KEY)?.trim()) throw new BudgetError("no_key");
  if (process.env.VERCEL && !store()) throw new BudgetError("no_shared_store");
}

/** Refuses to start a turn that could not finish. Does not reserve anything. */
export async function requireCalls(needed: number, kind: Kind = "llm") {
  if ((await callsLeft(kind)) < needed) throw new BudgetError("budget");
}

export async function callsLeft(kind: Kind = "llm"): Promise<number> {
  const purse = purseOf(kind);
  assertEnabled(purse);
  return purse.limit() - (store() ? await redis("GET", purse.key) : fileCount(purse));
}

/** Counts one call before it is sent. A failed call stays counted because it may be billed. */
export async function reserveCall(kind: Kind) {
  const purse = purseOf(kind);
  assertEnabled(purse);
  if (store()) {
    if ((await redis("INCR", purse.key)) > purse.limit()) {
      await redis("DECR", purse.key);
      throw new BudgetError("budget");
    }
    return;
  }
  // Synchronous on purpose: nothing in this process can run between the read and the write.
  if (fileCount(purse) >= purse.limit()) throw new BudgetError("budget");
  try {
    mkdirSync(/* turbopackIgnore: true */ dirname(purse.file()), { recursive: true });
    appendFileSync(/* turbopackIgnore: true */ purse.file(), `${new Date().toISOString()} ${kind}\n`);
  } catch {
    throw new BudgetError("store_error");
  }
}

const hits = new Map<string, { n: number; until: number }>();

/** Per-visitor limit. The address header is believed only where a proxy sets it: elsewhere anyone can write it,
 * so everyone shares one limit. Only a short-lived hash of the address is kept. */
export async function withinRate(req: Request): Promise<boolean> {
  const proxied = !!process.env.VERCEL || process.env.TRUST_PROXY === "true";
  const ip = (proxied && req.headers.get("x-forwarded-for")?.split(",")[0].trim()) || "local";
  const minute = Math.floor(Date.now() / 60_000);
  const id = createHash("sha256").update(`${process.env.SARVAM_API_KEY}:${minute}:${ip}`).digest("hex").slice(0, 24);
  if (store()) {
    const n = await redis("INCR", `talab:rate:${id}`);
    if (n === 1) await redis("EXPIRE", `talab:rate:${id}`, "120");
    return n <= rateLimit();
  }
  const now = Date.now();
  for (const [k, v] of hits) if (v.until < now) hits.delete(k);
  const hit = hits.get(id) ?? { n: 0, until: now + 60_000 };
  hit.n++;
  hits.set(id, hit);
  return hit.n <= rateLimit();
}
