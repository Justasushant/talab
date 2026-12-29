import { z } from "zod";
import { lookUp, type Question } from "@/lib/gemini.ts";
import { DEVICES } from "@/lib/guides.ts";
import { errorCode, fail, guard, readLimited } from "@/lib/http.ts";
import { LANG_IDS } from "@/lib/lang.ts";
import { cleanQuery, SUBJECTS, type Subject } from "@/lib/query.ts";

export const maxDuration = 30;

const Body = z.discriminatedUnion("topic", [
  z.strictObject({ topic: z.literal("ideas"), query: z.string().max(80), lang: z.enum(LANG_IDS) }),
  z.strictObject({ topic: z.literal("phone_limits"), device: z.enum(DEVICES), lang: z.enum(LANG_IDS) }),
  z.strictObject({ topic: z.literal("resources"), subject: z.enum(Object.keys(SUBJECTS) as [Subject, ...Subject[]]), lang: z.enum(LANG_IDS) }),
]);

/** Called only after the person has agreed to the words on screen. */
export async function POST(req: Request) {
  const refused = await guard(req, "search", 1, "search");
  if (refused) return refused;
  const sent = await readLimited(req, 2000).catch(() => undefined);
  if (sent === null) return fail("too_large", 413);
  const body = Body.safeParse(await sent?.json().catch(() => null));
  if (!body.success) return fail("bad_request", 400);
  const { lang, ...asked } = body.data;
  let question: Question;
  if (asked.topic === "ideas") {
    const query = cleanQuery(asked.query);
    if (!query) return fail("not_general", 422);
    question = { topic: "ideas", query };
  } else question = asked;
  try {
    const result = await lookUp(question, lang, req.signal);
    return result ? Response.json(result, { headers: { "Cache-Control": "no-store" } }) : fail("nothing_found", 502);
  } catch (err) {
    const { code, status } = errorCode("search", err);
    return fail(code, status);
  }
}
