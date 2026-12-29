// What Talab may remember between conversations. Only on this device, only after a clear yes, only short facts.
import { cleanFacts } from "./facts.ts";
import { MEMORY_KINDS, type Fact } from "./types.ts";
import { normalize } from "./understand.ts";

export type Item = Fact & { id: string };
export type Memory = { on: boolean; items: Item[] };
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const KEY = "talab-memory-v1";
/** History of the first versions: craving, reason and time of each routine. */
const OLD = ["talab-log-v1", "talab-log-v2"];
const MAX = 30;
export const EMPTY: Memory = { on: false, items: [] };
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");

function parse(raw: string | null): unknown {
  try {
    return JSON.parse(raw ?? "null");
  } catch {
    return null;
  }
}

function clean(x: unknown): Memory {
  const m = x as Partial<Memory> | null;
  if (typeof m !== "object" || !m || !Array.isArray(m.items)) return EMPTY;
  const items = m.items.filter((i) => typeof i?.id === "string" && typeof i.text === "string" && MEMORY_KINDS.includes(i.kind));
  return { on: m.on === true, items: items.flatMap((i) => cleanFacts([i]).map((f) => ({ ...f, id: i.id }))).slice(-MAX) };
}

/** The old history becomes a few items that stay unused until memory is switched on. */
function fromOld(store: Store): Item[] {
  const counts = new Map<string, number>();
  for (const key of OLD) {
    const rows = parse(store.getItem(key));
    for (const r of Array.isArray(rows) ? rows : []) {
      const [what, why] = [String(r?.craving ?? r?.product ?? ""), String(r?.trigger ?? "")];
      if (![what, why].every((w) => /^[a-z_]{3,20}$/.test(w) && w !== "unknown" && w !== "other") || what === "substances") continue;
      const text = `${what}, ${why}`.replaceAll("_", " ");
      counts.set(text, (counts.get(text) ?? 0) + 1);
    }
  }
  const top = [...counts].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 3);
  return cleanFacts(top.map(([text]) => ({ kind: "trigger", text }))).map((f) => ({ ...f, id: newId() }));
}

/** Throws when the browser refuses to store. */
export function save(store: Store, memory: Memory): Memory {
  const next = clean(memory);
  store.setItem(KEY, JSON.stringify(next));
  return next;
}

export function load(store: Store): Memory {
  const memory = clean(parse(store.getItem(KEY)));
  if (!OLD.some((k) => store.getItem(k) !== null)) return memory;
  const next = { ...memory, items: [...fromOld(store), ...memory.items] };
  try {
    const saved = save(store, next);
    OLD.forEach((k) => store.removeItem(k)); // only once the new copy is stored
    return saved;
  } catch {
    return next;
  }
}

export const add = (memory: Memory, facts: Fact[]): Memory => {
  const items = [...memory.items];
  for (const f of cleanFacts(facts)) if (!items.some((i) => normalize(i.text) === normalize(f.text))) items.push({ ...f, id: newId() });
  return { on: true, items: items.slice(-MAX) };
};

export function clear(store: Store): Memory {
  [KEY, ...OLD].forEach((k) => store.removeItem(k));
  return EMPTY;
}

const LABEL = { trigger: "usual trigger", enjoys: "enjoys", helped: "helped before", disliked: "did not like", recurring: "keeps coming back" } as const;
/** What is sent with a conversation. Nothing at all while memory is off. */
export const toSend = (memory: Memory): string[] => (memory.on ? memory.items.slice(-12).map((i) => `${LABEL[i.kind]}: ${i.text}`.slice(0, 100)) : []);
