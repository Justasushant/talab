// Shared by the browser and the server. No secrets here.
import type { Lang } from "./lang.ts";

export const CATEGORIES = ["tobacco", "food", "caffeine", "scrolling", "gaming", "shopping", "alcohol", "substances", "other"] as const;
const TOBACCO = ["cigarette", "bidi", "khaini", "gutkha", "zarda", "paan_masala", "tobacco"] as const;
export const CRAVINGS = [...TOBACCO, "food", "caffeine", "scrolling", "gaming", "shopping", "alcohol", "substances", "other", "unknown"] as const;
export const TRIGGERS = ["tea_coffee", "stress", "after_meal", "social", "boredom", "lonely", "alcohol", "hunger", "tired", "screen", "other", "unknown"] as const;
export const SAFETY = ["normal", "medical_redirect", "substance_support", "withdrawal", "eating_disorder", "danger", "violence", "abuse", "urgent", "self_harm"] as const;
export type Category = (typeof CATEGORIES)[number];
export type Craving = (typeof CRAVINGS)[number];
export type Trigger = (typeof TRIGGERS)[number];
export type Safety = (typeof SAFETY)[number];
export type Risk = Exclude<Safety, "normal">;

export const categoryOf = (c: Craving): Category =>
  (TOBACCO as readonly string[]).includes(c) ? "tobacco" : c === "unknown" ? "other" : (c as Category);

/** What was already known when Talab asked its question. Used only without the AI. */
export type Followup = { craving: Craving; trigger: Trigger; asked: "craving" | "trigger" };

// ---- The conversation ----

/** `text` is what was said aloud. For Hinglish it is in Devanagari, and `caption` is the Roman version. */
export type Turn = { who: "user" | "talab"; text: string; caption?: string; cut?: boolean };

export const VERDICTS = ["none", "liked", "rejected", "helped", "did_not_help"] as const;
export type Verdict = (typeof VERDICTS)[number];
/** What Talab has understood so far. Lives only as long as the conversation. */
export type Notes = { craving: string; feeling: string; cause: string; need: string; tried: { idea: string; verdict: Verdict }[] };
export const NO_NOTES: Notes = { craving: "", feeling: "", cause: "", need: "", tried: [] };

export const MEMORY_KINDS = ["trigger", "enjoys", "helped", "disliked", "recurring"] as const;
export type MemoryKind = (typeof MEMORY_KINDS)[number];
export type Fact = { kind: MemoryKind; text: string };

/** What may be looked up. `phone_limits` and `resources` use fixed questions; only `ideas` carries words. */
export const TOPICS = ["ideas", "phone_limits", "resources"] as const;
export type Topic = (typeof TOPICS)[number];
export type Search = { topic: Topic; query: string };

/** `away`: how many sentences were about something else since the last move. */
type Away = { away?: number };
/** A riddle being played: which one, and how many hints were given. */
export type RiddleGame = { id: "shadow" | "clock" | "age"; hints: number } & Away;
/** The city game. `used`: all cities so far, the last one is the one to answer. `check`: Talab has just asked how the urge is. */
export type CityState = { id: "city"; hints: number; turns: number; used: string[]; check: boolean } & Away;
/** The silent number game: `answer` is what Talab thinks of, `low` and `high` are what the guesses have shown so far. */
export type NumberState = { id: "number"; answer: number; low: number; high: number; turns: number; hints: number } & Away;
/** Any other game, played by the model. `name`: which one, `notes`: what must be remembered, such as a secret or the score. */
/** `secret`: what the person still has to find. Checked against every reply, so that it is never given away. */
export type AnyGame = { id: "any"; name: string; notes: string; secret: string; turns: number };
/** Stone paper scissors. `hand`: Talab's next one, chosen before the person speaks. */
export type RpsState = { id: "rps"; hand: number; you: number; me: number; turns: number } & Away;
/** The person thinks of a number, and Talab finds it between `low` and `high`. */
export type FinderState = { id: "finder"; low: number; high: number; guess: number; turns: number } & Away;
export type Game = RiddleGame | CityState | NumberState | RpsState | FinderState | AnyGame;
export const isRiddle = (game: Game | null): game is RiddleGame => game !== null && ["shadow", "clock", "age"].includes(game.id);

export const PLACES = ["unknown", "shop", "near", "away"] as const;
export type Place = (typeof PLACES)[number];
export const REFUSABLE = ["water", "breath", "walk", "call", "timer", "game", "write", "music"] as const;
export type Refused = (typeof REFUSABLE)[number];
/** The fixed lines about an urge, so that none is repeated too soon. */
export const STEPS = ["first", "where", "shop", "checkShop", "walk", "near", "offer", "person", "what", "slip",
  "nod", "refuse", "refuse2", "desk", "desk2", "eat", "eat2", "study", "studyPhone", "sale", "own", "bet", "bet2", "ex", "ex2", "plan", "cut", "rest", "tell", "enjoy", "why", "round", "drive", "checkin"] as const;
export type Step = (typeof STEPS)[number];
/** What the conversation is about. "betting" is playing for money. */
export const ABOUTS = ["unknown", "harm", "caffeine", "food", "scrolling", "gaming", "shopping", "betting", "contact"] as const;
export type About = (typeof ABOUTS)[number];
/** What must be respected: cannot leave the seat, someone is watching, needs the phone, a countdown, owns one already,
 *  asked for no lecture, someone is offering it. */
export const LIMITS = ["seat", "watched", "phone", "hurry", "owns", "nolecture", "offered"] as const;
export type Limit = (typeof LIMITS)[number];
/** What the person is after. "told": they said what they hope for. "cut" and "free": their own plan about a habit, or none. */
export const GOALS = ["unknown", "break", "eat", "study", "told", "cut", "free"] as const;
export type Goal = (typeof GOALS)[number];
/** What is known about this conversation. Kept only as long as it lasts, never stored. `what`, `place`, `trigger`: something harmful. */
export type Urge = { what: Craving; place: Place; trigger: Trigger; no: Refused[]; said: Step[]; about: About; limits: Limit[]; goal: Goal };
export const NO_URGE: Urge = { what: "unknown", place: "unknown", trigger: "unknown", no: [], said: [], about: "unknown", limits: [], goal: "unknown" };

/** Everything the model returns beyond the words it says, after checking. */
export type Meta = { notes: Notes; search: Search | null; consent: "yes" | "no" | null; remember: Fact[]; quitline: boolean; end: boolean };

/** What /api/converse streams, besides audio. */
export type Event =
  | { type: "heard"; text: string; lang: Lang }
  | { type: "echo" }
  | { type: "risk"; risk: Risk; text: string; speech: string }
  | { type: "say"; text: string }
  | { type: "game"; game: Game | null }
  | { type: "urge"; urge: Urge; quitline: boolean; round?: boolean }
  | { type: "voice_off" }
  | { type: "caption"; text: string }
  | { type: "meta"; meta: Meta }
  | { type: "timing"; step: string; ms: number }
  | { type: "done" }
  | { type: "error"; code: string };

export type StatusResponse = { ai: boolean; search: boolean; turnLimit: number | null };
export type Source = { url: string; title: string };
/** Google's text is shown exactly as it came, next to its sources and search suggestions. */
export type ResearchResponse = { text: string; sources: Source[]; suggestions: string };
