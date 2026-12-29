// The one-minute round. It is the same every time, runs on the phone, costs nothing and needs no network.
// Order and contents follow the "4 Ds" of public-health advice: delay, deep breaths, drink water, do something else.
import type { Lang } from "./lang.ts";
import { careText } from "./duel.ts";
import type { Spoken } from "./spoken.ts";
import type { Craving, Refused } from "./types.ts";

export const ROUND_S = 60;
type Part = "breathe" | "mouth" | "water" | "move" | "seat" | "delay";
export type RoundStep = { id: Part; from: number };

const CHEWED: Craving[] = ["khaini", "gutkha", "zarda", "paan_masala"];
const SMOKED: Craving[] = ["cigarette", "bidi"];

/** `no`: what does not work for this person. `seated`: they cannot get up. The rest is stretched to a full minute. */
export function roundSteps(product: Craving, no: readonly Refused[] = [], seated = false): RoundStep[] {
  const go: Part = seated ? "seat" : "move";
  const plan: [Part, number][] =
    CHEWED.includes(product) ? [["mouth", 16], ["breathe", 24], [go, 10], ["delay", 10]]
    : SMOKED.includes(product) ? [["breathe", 24], ["water", 12], [go, 12], ["delay", 12]]
    : [["breathe", 24], ["mouth", 14], [go, 12], ["delay", 10]];
  const left = plan.filter(([id]) => !(id === "breathe" && no.includes("breath")) && !((id === "water" || id === "mouth") && no.includes("water")) && !(id === "move" && no.includes("walk")));
  const total = left.reduce((sum, [, s]) => sum + s, 0);
  let at = 0;
  return left.map(([id, s]) => {
    const from = Math.round((at / total) * ROUND_S);
    at += s;
    return { id, from };
  });
}
export const roundText = (id: Part, lang: Lang): Spoken => careText(lang, (c) => c[id]);
