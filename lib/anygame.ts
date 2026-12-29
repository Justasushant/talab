// Which game somebody asks for, when it is not one the app runs by itself. The model plays that one with them.
import { heard } from "./session.ts";
import { sound } from "./sound.ts";
import type { AnyGame } from "./types.ts";
import { normalize } from "./understand.ts";

const KNOWN: [RegExp, string][] = [
  [heard("(ab )?(main|mai|me|mein) (\\w+ ){0,2}(puchh?u\\w*|puchh?ta|puchh?ti)", "(meri|mera|mere) (paheli|riddle)", "(ab )?meri (bari|baari) (hai )?(puchh?\\w*)", "(let me|i ll|i will|can i) ask (you )?(a |one )?riddle"), "the person asks riddles or questions, and Talab answers with a real guess"],
  [heard("(20|bis|tventi|twenty) (question\\w*|kvestion\\w*|kveshchan\\w*|saval\\w*|sval\\w*)"), "twenty questions"],
  [heard("antakshari|antyakshari|antakshri"), "antakshari with song titles only: each title starts with the last letter of the one before; never lyrics"],
  [heard("(truth|truth|trut|truath|sach) (or|ya|and|aur) (dare|der|deyar|dear|himmat)"), "truth or dare"],
  [heard("(kahani|kahaani|story|stori) (\\w+ ){0,3}(banate|banaye|banaen|banayenge|game|gem|khel\\w*|together)", "(make|build|tell) (up )?(a )?story (together|with me)"), "building a story together, one sentence each"],
  [heard("(word|vard|vord|shabd\\w*|lafz) (chain|chen|game|gem|building|khel\\w*)"), "word chain: each word starts with the last letter of the one before"],
  [heard("vo?uld you rather|yeh? ya voh?|this or that|dis or dat"), "this or that: both choose, and say why"],
  [heard("(rapid|repid) (fire|fayar|faiyar)"), "rapid fire: quick questions, taking turns to ask"],
  [heard("(bollyvood|bollywood|boliv\\w*|film\\w*|movie|muvi|cricket|kriket|gk|general knowledge|science|music) (\\w+ )?(quiz|kviz|kvij|kuij|guess\\w*|ges\\w*|game|gem)|(quiz|kviz|kvij|kuij|kviij) (\\w+ ){0,2}(khel\\w*|karo|karte|shuru|start)"), "a quiz on the topic they like: take turns to ask"],
  [heard("(cricketer|kriketar|animal|enimal|janvar|rang|colou?r|kalar|actor|aktar|hero|player|khiladi|desh|country|kantri|fal|fruit|jagah) (\\w+ )?(gues\\w*|ges\\w*)( \\w+){0,3}", "gues\\w* (the |a |an )?(cricketer|animal|colou?r|actor|player|country|fruit)"), "guess who or what: Talab thinks of one, and the person asks yes or no questions"],
  [heard("(emoji|imoji) (\\w+ )?(game|gem|guess|khel\\w*)|dumb ?charade?s?|dam ?sharaj"), "guess the film from a spoken description, taking turns"],
  [heard("(two|2|do) (truths?|sach) (\\w+ )?(a |one |ek |1 )?(lie|jhuth)"), "two truths and a lie, taking turns"],
  [heard("(tic tac toe|tik tak to\\w*|jiro kata|zero kata|kata jiro|x and o)"), "tic tac toe by voice: squares 1 to 9, say the board's taken squares briefly"],
  [heard("(name place animal\\w*|naam jagah\\w*|nam jagah\\w*|atlas|hangman|hengman)"), "the game they named: play it by voice, taking turns"],
];
/** "Chess khelte hain", "let's play charades" */
const LETS = heard("(\\w+(?: \\w+){0,3}) (khelte (hai|hain|hen|he)|khelenge|khelo|khele|khelein|khelna (hai|chahiye|he))");
const LETS_EN = / (?:let s|lets|can we|could we|shall we|i want to|i wanna|want to) play (?:a game of |some |the )?([a-z0-9]+(?: [a-z0-9]+){0,3}?)(?: game)?(?: together| with me| now| please)* $/;
/** Words that name no game, or one the app has itself, or one on a screen. */
const PLAIN = new Set("koi kuch kuchh ek chalo chal ab abhi hum ham tum main mai sath saath mil milke milkar aur or dusra dusri naya nayi mast acha achha accha phir fir game games gem gems khel a an the something some anything any it this that with me again same yeh ye voh vo together yar bhai dost please plij jo vala vali apna apni mera meri mere tumhara hai kya to na thoda thodi der good nice fun another different new city cities sheher shehar seher saher sahar shahar shaharo shehero riddle riddles paheli number numbar nambar guessing number".split(" "));
/** Games on a phone, for money, about drink, or that hurt people are not for playing here. */
const NOT_HERE = heard("pubg|pabji|bgmi|free ?fire|fri fayar|video game\\w*|mobile game\\w*|(phone|phon|online|onlain) (par |pe |vala )?game|match|ranked|rank|candy crush|minecraft|valorant|(satta|satte|matka|jua|jue|juaa|casino|kasino|poker|pokar|rummy|rami|teen patti|tin pati|bet\\w*|paise|paisa|paiso|money|lottery|dream ?11)", "(drinking|sharab|daru|beer|peg|shots?) (\\w+ )?(game|gem|khel\\w*)", "(blue ?vhale|choking|roulette|rulet|knockout|pass out) ?(challenge|game)?", "(dost|bache|bachche|log|vo|voh|bhai) (\\w+ )?(\\w+ )?khelte");

/** The game somebody names, described for the model. null: none, or one the app starts by itself. */
export function namedGame(text: string): string | null {
  const s = sound(text);
  const t = normalize(text);
  if (NOT_HERE.test(s) || t.trim().split(" ").length > 14 || / (nahi|mat) (khel\w*|chahiye) /.test(s)) return null;
  const known = KNOWN.find(([re]) => re.test(s) || re.test(t));
  if (known) return known[1].replace("the game they named", known[0].exec(s)?.[0].trim() ?? known[0].exec(t)?.[0].trim() ?? "");
  const words = (LETS.exec(s)?.[1] ?? LETS_EN.exec(t)?.[1] ?? "").split(" ").filter((w) => w && !PLAIN.has(w));
  return words.length ? words.join(" ").slice(0, 40) : null;
}

/** "Which games are there?" */
const WHICH = heard("(kaun\\w*|kon\\w*|konsa|kya kya|kitne|aur kya) (\\w+ ){0,3}(game|games|gem|khel\\w*)", "(game|games|gem) (\\w+ ){0,2}(kaun\\w*|kon ?s\\w*|kya kya)", "(which|what|vhich|vhat) (\\w+ ){0,2}(games?|can (we|you|i) play)");
export const asksWhich = (text: string) => WHICH.test(sound(text)) || WHICH.test(normalize(text));

export const anyGame = (name: string): AnyGame => ({ id: "any", name: name.slice(0, 160), notes: "", secret: "", turns: 0 });
