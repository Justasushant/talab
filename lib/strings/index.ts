import type { Lang } from "../lang.ts";
import en, { type Strings } from "./en.ts";
import hi from "./hi.ts";
import hinglish from "./hinglish.ts";
import bn from "./bn.ts";
import mr from "./mr.ts";
import te from "./te.ts";
import ta from "./ta.ts";
import gu from "./gu.ts";
import kn from "./kn.ts";
import ml from "./ml.ts";
import pa from "./pa.ts";
import od from "./od.ts";

export type { Strings };
export type NoteKey = keyof Strings["notes"];
export const STRINGS: Record<Lang, Strings> = { en, hi, hinglish, bn, mr, te, ta, gu, kn, ml, pa, od };
