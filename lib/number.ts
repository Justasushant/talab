// "I'm thinking of a number": a silent game for a desk, a bus or a waiting room. No sound and no movement needed.
import type { Lang } from "./lang.ts";
import { sound } from "./sound.ts";
import { both, sessionText, type Spoken } from "./spoken.ts";
import type { NumberState } from "./types.ts";
import { normalize } from "./understand.ts";

export const MOST = 50;
export type NumberMove = { say: Spoken; game: NumberState | null };

const HINDI = `ek|do|tin,teen|char,chaar|panch,paanch|chhah,che,chhe|sat,saat|ath,aath|nau|das|gyarah,gyara,igyarah|barah,bara|terah,tera|chaudah,chauda|pandrah,pandra|solah,sola|satrah,satra|atharah,athara,attharah|unnis|bis,bees|ikkis,ekkis|bais,baees|teis,tais|chaubis|pachchis,pachis|chhabbis,chabbis|sattais,satais|atthais,athais|untis,unattis|tis|ikattis,iktis|battis,batis|taintis,tetis|chauntis,chautis|paintis|chhattis,chattis|saintis|adtis,artis|untalis,unchalis|chalis,chaalis|iktalis|bayalis|taintalis,tetalis|chavalis,chauvalis|paintalis|chhiyalis,chiyalis|saintalis|adtalis,artalis|unchas,unchaas|pachas,pachaas`;
const ONES = "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const WORDS = new Map<string, number>();
HINDI.split("|").forEach((names, i) => names.split(",").forEach((w) => WORDS.has(sound(w).trim()) || WORDS.set(sound(w).trim(), i + 1)));
WORDS.set("kudi", 20); // Bengali
const ENGLISH = new Map(ONES.map((w, i) => [w, i + 1]));
["twenty", "thirty", "forty", "fifty"].forEach((w, i) => {
  ENGLISH.set(w, (i + 2) * 10);
  if (i < 3) ONES.slice(0, 9).forEach((o, k) => ENGLISH.set(`${w} ${o}`, (i + 2) * 10 + k + 1));
});

const SPOKEN = new Set([...ENGLISH.keys()].flatMap((w) => sound(w).trim().split(" ")));
/** What may stand next to a spoken number. "Ek minute" and "do baje" are not guesses. */
const AROUND = new Set("hai hain kya shayad mera meri guess ges number nambar to toh ab fir ho hoga me se is it its maybe perhaps i think say mai main bolta bolti sochta sochti lagta mujhe try trai chalo achha ok yar yeh ye vo is".split(" "));
const UNIT = / (min\w*|sec\w*|sek\w*|ghant\w*|hours?|baje|rup\w*|rs|din|days?|saal|sal|percent) /;

/** The number in a short answer: "25", "२५", "pachchis hai kya?", "twenty five". Null when there is none, or more than one. */
export function findNumber(text: string): number | null {
  if (UNIT.test(sound(text))) return null;
  const digits = text.match(/\p{Nd}+/gu);
  if (digits) return digits.length > 1 ? null : Number([...digits[0]].map((c) => { const n = c.codePointAt(0)!; return n < 0x100 ? n - 0x30 : (n - 0x66) & 0x7f; }).join(""));
  const t = normalize(text).trim();
  const rest = sound(text).trim().split(" ").filter((w) => !WORDS.has(w) && !SPOKEN.has(w) && !AROUND.has(w));
  if (rest.length) return null;
  const two = [...ENGLISH].filter(([w]) => ` ${t} `.includes(` ${w} `)).sort((a, b) => b[0].length - a[0].length)[0];
  if (two) return two[1];
  const found = sound(text).trim().split(" ").flatMap((w) => WORDS.get(w) ?? []);
  return found.length === 1 ? found[0] : null;
}

const say = (lang: Lang, key: "higher" | "lower" | "numRight" | "numHint" | "numAsk", n: Partial<Record<"n" | "a" | "b", number>> = {}): Spoken => {
  const { caption, speech } = sessionText(lang, key);
  const fill = (s: string) => s.replace(/\{(\w)\}/g, (_, k: "n" | "a" | "b") => String(n[k]));
  return { caption: fill(caption), speech: fill(speech) };
};

/** `desk`: also says that they can stay where they are. */
export const startNumber = (lang: Lang, desk: boolean, answer = 1 + Math.floor(Math.random() * MOST)): { say: Spoken; game: NumberState } =>
  ({ say: sessionText(lang, desk ? "numDesk" : "numStart"), game: { id: "number", answer, low: 1, high: MOST, turns: 0, hints: 0 } });

/** Each hint halves what is left, without giving the number away. The last one tells it. */
export function hintNumber(game: NumberState, lang: Lang): NumberMove {
  if (game.hints >= 2 || game.high - game.low < 3) return { say: say(lang, "numRight", { n: game.answer }), game: null };
  const width = Math.ceil((game.high - game.low) / 4);
  const [low, high] = [Math.max(game.low, game.answer - width), Math.min(game.high, game.answer + width)];
  return { say: say(lang, "numHint", { a: low, b: high }), game: { ...game, low, high, hints: game.hints + 1 } };
}

export function guessNumber(game: NumberState, n: number, lang: Lang): NumberMove {
  if (n === game.answer) return { say: say(lang, "numRight", { n }), game: null };
  const next = { ...game, turns: game.turns + 1, low: n < game.answer ? Math.max(game.low, n + 1) : game.low, high: n > game.answer ? Math.min(game.high, n - 1) : game.high };
  // Every fourth miss: say what the guesses have shown, so that it never becomes tedious.
  if (next.turns % 4 === 0) return { say: say(lang, "numHint", { a: next.low, b: next.high }), game: next };
  return { say: say(lang, n < game.answer ? "higher" : "lower", { n }), game: next };
}
/** They have given up: the number is told, and the game is over. */
export function revealNumber(game: NumberState, lang: Lang): NumberMove {
  const tell = both(lang, (s) => s.riddle.reveal);
  const feels = both(lang, (s) => s.riddle.checkIn);
  const fill = (x: string) => x.replace("{a}", String(game.answer));
  return { say: { caption: `${fill(tell.caption)} ${feels.caption}`, speech: `${fill(tell.speech)} ${feels.speech}` }, game: null };
}
export const askNumber = (game: NumberState, lang: Lang): NumberMove => ({ say: say(lang, "numAsk"), game });
