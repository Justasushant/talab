// Ordinary talk while a game is open. "Kuch nahi", "achha suno" and "kaam bahut hai" are no moves in any game.
import { sound } from "./sound.ts";
import { isRiddle, type Game } from "./types.ts";

const WORDS = new Set((
  // greetings, fillers, questions
  "hello helo hi hey bye namaste ok oke okay achha acha accha theek thik are arre arey oye suno sun sunao sunaiye sunna sunte bolo bolna bolti bolta batao batana bataiye kya kaise kaisa kaisi kaun kab kahan kyun kyu kyon kitna kitne kitni kuch kuchh koi or good morning night evening nice thanks thenks please sorry what why how who when where tell something nothing am is are was you your i we they not dont want need feel feeling " +
  // body, mood, day
  "bore bor boring thak thaka thaki thakan tired neend nind bhukh bhookh pyas garmi sardi thand thanda baris barish mausam vether mast maja mood mud man mann dil dard dukh udas akela akeli khush gussa pareshan tension tensan chinta dar yad bimar bukhar tabiyat rat raat din subah sham aj kal abhi parson time taim late let " +
  // people and places
  "mummy mumy mami papa ma maa bhai behen bahan didi dost yar biwi bivi pati beta beti bachcha bacha boss bos sir log ladka ladki girlfriend boyfriend ghar ofis ofice office college school bahar dukan " +
  // things and doing
  "bahut kaam bat baat gana gaana khana chai pani phone fon mobail mobile light lait paisa paise exam padhai homvork cricket kriket match film movie shaadi shadi party gym naukri job reel reels love lekin magar matlab mushkil dekho dekh dekha dekhna karna karni karo karte karta kaho lagta lagti lag laga raha rahi rahe tha thi gaya gayi aya aaya aayi ayi hua hui chali chala chalo ja jana jaana jao ana aana sona soya soyi uthna mila mili milna rona ro ruko roj daant dant naraz ladai jhagda help madad samajh pata sach sab aise"
).split(" ").flatMap((w) => sound(w).trim().split(" ")));
// These carry a move as well: "kam" is lower, "or" is part of names.
for (const w of ["is", "or", "kam"]) WORDS.delete(w);
/** Around a move they mean nothing: "achha, Lucknow", "mera Leh hai", "theek hai, pathar". */
const AROUND = new Set("achha acha accha ok oke okay thik ab chalo are yar bhai bolta bolti sun suno raha rahi hai haan han to toh mera meri".split(" ").flatMap((w) => sound(w).trim().split(" ")));

const split = (text: string) => sound(text).trim().split(" ").filter(Boolean);
/** Nothing but talk, or a sentence about something: no move in a game. `move`: what was taken for one. */
export function isEveryday(text: string, move = ""): boolean {
  const taken = new Set(split(move));
  const words = split(text).filter((w) => !taken.has(w));
  const talk = words.filter((w) => WORDS.has(w));
  return move ? talk.some((w) => !AROUND.has(w)) : talk.length > 0;
}

/** "Hmm", "let me think": still in the game. */
const THINKING = / (h+m+|um+|soch\w*|ek (minat|minute|second|sekand|min)|ruko|think\w*|vait|wait|hint|yad) /;
/** How often something else may be said before the game is over. */
const AWAY = 2;
/** The game after a sentence that was no move: it waits once, and then it is over. */
export function waiting(game: Game | null, text: string): Game | null {
  if (!game || game.id === "any" || THINKING.test(sound(text))) return game;
  if (isRiddle(game) && mayBeGuess(text)) return game; // a wrong guess, perhaps the tenth
  const away = (game.away ?? 0) + 1;
  return away >= AWAY ? null : { ...game, away };
}
/** The game goes on: nothing is counted any more. */
export function resumed<G extends Game | null>(game: G): G {
  if (!game || game.id === "any" || game.away === undefined) return game;
  const { away: _, ...rest } = game;
  return rest as G;
}
const ASKED = new Set("kya ye yeh vo voh wo koi is it a the hai hain ho sakta sakti shayad what to toh yar are achha".split(" ").flatMap((w) => sound(w).trim().split(" ")));
/** Could this be a guess at a riddle? "Parchhai", "kya ye ped hai", but not "kya hua" or "kaam bahut hai". */
export function mayBeGuess(text: string): boolean {
  const named = split(text).filter((w) => !ASKED.has(w));
  return named.length > 0 && named.length <= 4 && !isEveryday(named.join(" "));
}
