// The craving log: when, what, why and how it went. Only in this browser, never sent anywhere.
import { CRAVINGS, TRIGGERS, type Craving, type Trigger } from "./types.ts";

export const LOG_KEY = "talab-journal-v1";
export const OUTCOMES = ["resisted", "partly", "used"] as const;
export type Outcome = (typeof OUTCOMES)[number];
export const PRODUCTS = ["khaini", "gutkha", "zarda", "paan_masala", "bidi", "cigarette", "tobacco"] as const satisfies readonly Craving[];
export type Product = (typeof PRODUCTS)[number] | "unknown";
export const REASONS = ["tea_coffee", "stress", "after_meal", "social", "boredom", "lonely", "tired", "alcohol", "other"] as const satisfies readonly Trigger[];
export type Reason = (typeof REASONS)[number] | "unknown";
/** `round`: the whole minute was done. */
export type Entry = { id: string; at: number; product: Product; trigger: Reason; outcome: Outcome; round: boolean };
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const MAX = 1000;
export const newEntry = (e: { product: Craving; trigger: Trigger; outcome: Outcome; round: boolean }, at = Date.now()): Entry => ({
  id: `${at.toString(36)}-${Math.random().toString(36).slice(2, 8)}`, at, outcome: e.outcome, round: e.round,
  product: (PRODUCTS as readonly string[]).includes(e.product) ? (e.product as Product) : "unknown", trigger: toReason(e.trigger),
});
export const toReason = (t: Trigger): Reason => ((REASONS as readonly string[]).includes(t) ? (t as Reason) : t === "unknown" ? "unknown" : "other");

const fine = (e: Partial<Entry> | null): e is Entry =>
  !!e && typeof e.id === "string" && Number.isFinite(e.at) && (CRAVINGS as readonly unknown[]).includes(e.product) && (TRIGGERS as readonly unknown[]).includes(e.trigger)
  && (OUTCOMES as readonly unknown[]).includes(e.outcome) && typeof e.round === "boolean";
/** Newest first. */
const order = (all: Entry[]) => [...all].sort((a, b) => b.at - a.at).slice(0, MAX);

export function loadLog(store: Store): Entry[] {
  try {
    const all: unknown = JSON.parse(store.getItem(LOG_KEY) ?? "[]");
    return Array.isArray(all) ? order(all.filter(fine).map(({ id, at, product, trigger, outcome, round }) => ({ id, at, product, trigger, outcome, round }))) : [];
  } catch {
    return [];
  }
}
/** Throws when the browser refuses to store. */
export function saveLog(store: Store, all: Entry[]): Entry[] {
  const next = order(all);
  if (next.length) store.setItem(LOG_KEY, JSON.stringify(next));
  else store.removeItem(LOG_KEY);
  return next;
}

/** Cravings resisted since the last time it ended in use. "Partly" neither counts nor starts over. */
export function streak(log: Entry[]): number {
  let n = 0;
  for (const e of order(log)) {
    if (e.outcome === "used") break;
    if (e.outcome === "resisted") n++;
  }
  return n;
}

export const DAY_TIMES = ["morning", "afternoon", "evening", "night"] as const;
export type DayTime = (typeof DAY_TIMES)[number];
export const dayTime = (at: number): DayTime => {
  const h = new Date(at).getHours();
  return h >= 5 && h < 12 ? "morning" : h >= 12 && h < 17 ? "afternoon" : h >= 17 && h < 21 ? "evening" : "night";
};
/** Fewer entries than this say nothing about a pattern. */
export const ENOUGH = 5;
const WEEK_MS = 7 * 86_400_000;
/** The one that comes up most. null: seen only once, or two are level. */
function most<T>(list: T[]): T | null {
  const counts = [...new Set(list)].map((x) => [x, list.filter((y) => y === x).length] as const).sort((a, b) => b[1] - a[1]);
  return !counts.length || counts[0][1] < 2 || counts[0][1] === counts[1]?.[1] ? null : counts[0][0];
}
export type Insights = { trigger: Reason | null; time: DayTime | null; resisted: number; total: number };
export function insights(log: Entry[], now = Date.now()): Insights | null {
  const week = log.filter((e) => e.at <= now && e.at > now - WEEK_MS);
  if (week.length < ENOUGH) return null;
  return {
    trigger: most(week.map((e) => e.trigger).filter((t) => t !== "unknown")), time: most(week.map((e) => dayTime(e.at))),
    resisted: week.filter((e) => e.outcome === "resisted").length, total: week.length,
  };
}
