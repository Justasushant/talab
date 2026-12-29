// Did the reply give away what the person still has to guess? "Mere dimaag mein 42 hai, ab guess karo."
import { findHand } from "./duel.ts";
import { findNumber } from "./number.ts";
import { ANSWER_PLEASE } from "./riddles.ts";
import { heard } from "./session.ts";
import { sound } from "./sound.ts";
import { normalize } from "./understand.ts";

const parts = (secret: string) => secret.split(/[/,;|]/).map((x) => sound(x)).filter((x) => x.trim());
/** "Ek film" and "do log" are not numbers somebody has thought of. */
const numbers = (text: string) => text.split(/[\s,.!?।]+/).flatMap((w) => { const n = findNumber(w); return n === null || (n < 3 && !/\p{Nd}/u.test(w)) ? [] : [n]; });
/** Is the secret, in any of its spellings, among these words? */
export function mentions(text: string, secret: string): boolean {
  const n = findNumber(secret);
  return n !== null ? numbers(text).includes(n) : parts(secret).some((x) => sound(text).includes(x));
}

const MINE = "(mera|meri|mere|maine|mene|main|mai|my|i|i m|im)";
const THOUGHT = heard("(soch[ai]|chun[ai]) (hu[ai]) (\\w+ )?(number|nambar|numbar)", `${MINE} (\\w+ ){0,4}(number|nambar|numbar|dimag|dimaag|soch\\w*|secret|sikret|thinking|thought|think|picked|chose|chuna|mind)`);
const MY_HAND = heard(`${MINE} (\\w+ ){0,3}(rok|rock|stone|ston|pathar|paper|pepar|kagaj|sci?s+\\w*|sijar\\w*|kainchi)`);
const REVEALS = heard("(jawab|javab|ansar|answer|uttar) (to )?(hai|tha|thi|is|vas|h)", "(pehla|pahla|dusra|tisra|first|second|third|akhri) (vala |vali |one |statement )?(hi )?(\\w+ )?(jhuth|jhut|lie|lai|sach)( hai| tha| he)?", "(it (s|vas|is)|its) (a|an|the) \\w+");
const GAVE_UP = heard("(nahi pata|pata nahi|bata do|batao na|bata de|no idea|dont knov|tum hi batao)");

export type Leak = "number" | "hand" | "secret" | null;
/** `heard`: what the person has just said. Once they have guessed it or given up, it may be told. */
export function leak(reply: string, said: string, secret: string, playing: boolean): Leak {
  const up = ANSWER_PLEASE.test(normalize(said)) || GAVE_UP.test(sound(said));
  if (up) return null;
  if (secret && mentions(reply, secret) && !mentions(said, secret)) return "secret";
  for (const line of reply.split(/[.?!।]+/)) {
    const found = numbers(line);
    if (found.length === 1 && THOUGHT.test(sound(line)) && !/ (minut\w*|min|din|bar|baje|saval\w*|kveshchan\w*|qu?estions?|kvestions?) /.test(sound(line)) && !numbers(said).includes(found[0])) return "number";
    // The model tells the answer to its own riddle although nobody has guessed it or given up.
    if (playing && !/\?\s*$/.test(reply.slice(0, reply.indexOf(line) + line.length + 1)) && REVEALS.test(sound(line)) && !sound(said).split(" ").some((w) => w.length > 3 && sound(line).includes(` ${w} `)) && !/ (nahi|not|kya|hint|galat|vrong) /.test(sound(line))) return "secret";
    if (playing && findHand(line) !== null && MY_HAND.test(sound(line)) && findHand(said) === null) return "hand";
  }
  return null;
}
