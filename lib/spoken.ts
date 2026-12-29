// Texts written and checked by people. Used for safety, and wherever the model may not speak.
import { LANGS, type Lang } from "./lang.ts";
import { STRINGS, type Strings } from "./strings/index.ts";
import { AGAIN, COACH, type Coach } from "./strings/coach.ts";
import { SESSION, type SessionText } from "./strings/session.ts";
import type { Risk } from "./types.ts";

export type Spoken = { caption: string; speech: string };

/** Help numbers are read digit by digit. */
const digits = (text: string) => text.replace(/\d{3,}/g, (n) => [...n].join(" "));

/** Hinglish is read in Roman letters but spoken from Devanagari, which sounds right. */
export const both = (lang: Lang, pick: (s: Strings) => string): Spoken => ({
  caption: pick(STRINGS[lang]),
  speech: digits(pick(STRINGS[lang === "hinglish" ? "hi" : lang])),
});

/** The same, for the words around a harmful urge and the city game. */
export const coachText = (lang: Lang, key: keyof Coach): Spoken => ({ caption: COACH[lang][key], speech: COACH[lang === "hinglish" ? "hi" : lang][key] });
/** The same line in other words, if Talab has said it before in this conversation. `from`: which wording comes first. */
export function reworded(say: Spoken, lang: Lang, earlier: readonly string[], from = 0): Spoken {
  const voice = lang === "hinglish" ? "hi" : lang;
  let { caption, speech } = say;
  for (const key of Object.keys(AGAIN[lang] ?? {}) as (keyof Coach)[]) {
    const shown = [COACH[lang][key], ...AGAIN[lang]![key]!], spoken = [COACH[voice][key], ...AGAIN[voice]![key]!];
    if (!caption.includes(shown[0]) || !speech.includes(spoken[0])) continue;
    const order = spoken.map((_, i) => (i + from) % spoken.length);
    // How many turns ago each was heard. Never heard is best, then the one longest ago.
    const heard = (i: number) => earlier.findLastIndex((e) => e.includes(spoken[i]));
    const i = order.reduce((best, x) => (heard(x) < heard(best) ? x : best));
    [caption, speech] = [caption.replace(shown[0], shown[i]), speech.replace(spoken[0], spoken[i])];
  }
  return { caption, speech };
}
/** The same, for goals and limits, how to say no, and the number game. */
export const sessionText = (lang: Lang, key: keyof SessionText): Spoken => ({ caption: SESSION[lang][key], speech: SESSION[lang === "hinglish" ? "hi" : lang][key] });

const RISK_TEXT: Record<Risk, (s: Strings) => string> = {
  urgent: (s) => s.urgent,
  self_harm: (s) => s.selfHarm,
  danger: (s) => s.danger,
  violence: (s) => s.violence,
  abuse: (s) => s.abuse,
  withdrawal: (s) => s.withdrawal,
  substance_support: (s) => s.support.text,
  eating_disorder: (s) => s.eating,
  medical_redirect: (s) => s.medical,
};
export const riskText = (risk: Risk, lang: Lang) => both(lang, RISK_TEXT[risk]);
export const localeOf = (lang: Lang) => LANGS[lang].locale;
