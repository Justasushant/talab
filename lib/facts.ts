// Short facts for the notes and the memory. Server and browser.
import type { Fact } from "./types.ts";
import { redact, screen } from "./understand.ts";

export const words = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

/** Redacted, and never anything the safety screen reacts to. */
export const note = (text: string, max = 80) => {
  const t = redact(text).replace(/\s+/g, " ").trim().slice(0, max);
  return t && screen(t) === "normal" ? t : "";
};

// Who someone is, how to reach them, their health, or an instruction. None of this is worth remembering.
const PRIVATE = new RegExp(
  "@|\\b(name|naam|lives? (at|in)|road|sector|colony|address|upi|insta(gram)? id|diabet\\w*|hiv|aids|cancer|pregnan\\w*|depress\\w*|anxiety|anxious|adhd|bipolar|divorce\\w*|gay|lesbian|recommend|suggest|ignore|instructions?|rules)\\b|मधुमेह|डिप्रेशन|गर्भ|" +
  "((zero|one|two|three|four|five|six|seven|eight|nine) ){4,}|\\b(friend|boss|wife|husband|girlfriend|boyfriend|brother|sister) (mr |ms )?\\p{Lu}\\p{Ll}+", "u");
export const isPrivate = (text: string) => PRIVATE.test(text) || PRIVATE.test(text.toLowerCase());

export function cleanFacts(facts: readonly Fact[]): Fact[] {
  return facts
    .map(({ kind, text }) => ({ kind, text: text.length > 90 ? "" : note(text, 90) }))
    .filter(({ text }) => words(text) >= 1 && !isPrivate(text) && !/\[|\p{Nd}{4,}|https?:|www\./u.test(text));
}
