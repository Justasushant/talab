// Two games in which somebody keeps a secret: stone paper scissors, and "think of a number and I find it".
// The app plays them, not the AI: a model that has to say a secret in order to remember it gives the game away.
import type { Lang } from "./lang.ts";
import { MOST } from "./number.ts";
import { heard } from "./session.ts";
import { sound } from "./sound.ts";
import { both, type Spoken } from "./spoken.ts";
import { CARE, type Care } from "./strings/care.ts";
import type { FinderState, RpsState } from "./types.ts";

export const careText = (lang: Lang, pick: (c: Care) => string): Spoken => ({ caption: pick(CARE[lang]), speech: pick(CARE[lang === "hinglish" ? "hi" : lang]) });
const join = (...parts: Spoken[]): Spoken => ({ caption: parts.map((p) => p.caption).join(" "), speech: parts.map((p) => p.speech).join(" ") });
const fill = (text: string, n: Record<string, string | number>) => text.replace(/\{(\w)\}/g, (all, k: string) => String(n[k] ?? all));
const feels = (lang: Lang) => both(lang, (s) => s.riddle.checkIn);

// ---- Stone paper scissors ----
const TO_WIN = 3;
export type RpsMove = { say: Spoken; game: RpsState | null };
const pickHand = () => Math.floor(Math.random() * 3);
const HANDS = [
  heard("(stone|ston|rock|rok|pat+h?\\w*r\\w*|pavathar|dagad|kal|kall?[ua]|rayi|batu)"),
  heard("(paper|pepar|papar|kaga\\w*|kagi\\w*|kakit\\w*|kadala\\w*|katalas\\w*)"),
  heard("(sci?s+\\w*|sij+\\w*|kai?n?[ci]?h?ch?i|kain?chi|kanchi|kati?ri?|kat+a?r\\w*|kat+er\\w*|kathri\\w*)"),
];
/** The hand somebody names: 0 stone, 1 paper, 2 scissors. null: none, or more than one. */
export function findHand(text: string): number | null {
  const found = HANDS.flatMap((re, i) => (re.test(sound(text)) ? [i] : []));
  return found.length === 1 ? found[0] : null;
}
/** Talab's hand is fixed before the person says theirs, and is not named until then. */
export const startRps = (lang: Lang, hand = pickHand()): RpsMove => ({ say: careText(lang, (c) => c.rpsStart), game: { id: "rps", hand, you: 0, me: 0, turns: 0 } });
export function answerRps(game: RpsState, theirs: number, lang: Lang, next = pickHand()): RpsMove {
  const won = (theirs - game.hand + 3) % 3; // 0 the same, 1 the person, 2 Talab
  const now: RpsState = { ...game, you: game.you + Number(won === 1), me: game.me + Number(won === 2), turns: game.turns + 1, hand: next };
  const over = now.you >= TO_WIN || now.me >= TO_WIN;
  const lead = careText(lang, (c) => `${fill(c.had, { m: c.hands[game.hand] })} ${[c.tie, c.win, c.lose][won]}`);
  const n = { a: now.you, b: now.me };
  if (over) return { say: join(lead, careText(lang, (c) => fill(now.you > now.me ? c.overYou : c.overMe, n)), feels(lang)), game: null };
  return { say: join(lead, careText(lang, (c) => fill(c.again, n))), game: now };
}
export const askRps = (game: RpsState, lang: Lang): RpsMove => ({ say: careText(lang, (c) => c.rpsStart), game });

// ---- The person thinks of a number ----
export type FinderMove = { say: Spoken; game: FinderState | null };
const BIGGER = heard("(bada|badi|bade|bara|bari|bado|boro|bad|mota|moto|motha|vada|vadda|vavada|vad+[ae]|dod+a\\w*|ped+a\\w*|peri\\w*|perusa\\w*|peruch\\w*|valu\\w*|jyada|jada|adhik\\w*|upar|high|higher|big|bigger|greater|more|up)");
const SMALLER = heard("(chh?ot\\w*|lahan|nana|nano|chin+a\\w*|chik+a\\w*|cheru\\w*|kam|nich\\w*|low|lower|less|smaller|small|down)");
const THAT = heard("(sahi|han|haan|ha|ji|yes|yep|yeah|right|correct|korekt|karekt|bilkul|yahi|yehi|ihi|hach|yhi|thik|barobar|eta\\w*|etai|haan ji|ide\\w*|itu\\w*|a ja?|avunu|am|ama|sari|houdu|ate|hau|eita|pakad liya|mil gaya|that s it|thats it|you got it|got it|gotit)");
const READY = heard("soch (li|liya|lia|chuka|chuki|rakha)( hai)?|socha hua|(thought of|have|got|picked) one|ready|redi|sochi hai");
const NOT = / (nahi|na|no|not|nako|illa|kadu|alla|nuhen) /;

export function startFinder(lang: Lang, most = MOST): FinderMove {
  const guess = Math.floor((1 + most) / 2);
  return { say: careText(lang, (c) => fill(c.findStart, { m: most, n: guess })), game: { id: "finder", low: 1, high: most, guess, turns: 0 } };
}
/** null: the message was no answer. */
export function answerFinder(game: FinderState, text: string, lang: Lang): FinderMove | null {
  const s = sound(text);
  const [up, down] = [BIGGER.test(s), SMALLER.test(s)];
  if (up === down) {
    // "Okay, I have one" is where it starts, not the end.
    if (!up && READY.test(s)) return askFinder(game, lang);
    if (!up && THAT.test(s) && !NOT.test(s) && !(game.turns === 0 && /^ (ok|okay|thik hai|thik|ha thik hai) $/.test(s))) return { say: join(careText(lang, (c) => fill(c.findGot, { n: game.guess })), feels(lang)), game: null };
    return null;
  }
  const [low, high] = up ? [game.guess + 1, game.high] : [game.low, game.guess - 1];
  if (low > high) {
    const again = startFinder(lang, game.high > MOST ? 100 : MOST);
    return { say: join(careText(lang, (c) => c.findLost), again.say), game: again.game };
  }
  const guess = Math.floor((low + high) / 2);
  return { say: careText(lang, (c) => fill(c.findAsk, { n: guess })), game: { ...game, low, high, guess, turns: game.turns + 1 } };
}
export const askFinder = (game: FinderState, lang: Lang): FinderMove => ({ say: careText(lang, (c) => fill(c.findAsk, { n: game.guess })), game });
