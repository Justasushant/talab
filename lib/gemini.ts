// The only file that talks to Gemini. Server-side only. It gets a few general words and never the conversation.
// Parameters checked against https://ai.google.dev/gemini-api/docs (Interactions API, Dec 2026).
import { reserveCall } from "./budget.ts";
import { MANUALS, type Device } from "./guides.ts";
import { encourages } from "./guard.ts";
import { LANGS, type Lang } from "./lang.ts";
import { SUBJECTS, type Subject } from "./query.ts";
import type { ResearchResponse, Source } from "./types.ts";

function base() {
  const test = process.env.GEMINI_TEST_BASE_URL;
  if (!test) return "https://generativelanguage.googleapis.com";
  if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(test)) throw new Error("GEMINI_TEST_BASE_URL must be http://127.0.0.1:<port>");
  return test;
}

export type Question = { topic: "ideas"; query: string } | { topic: "phone_limits"; device: Device } | { topic: "resources"; subject: Subject };

/** Reading about health and habits comes only from public health bodies. */
const TRUSTED = ["who.int", "gov.in", "nic.in", "nimhans.ac.in", "nih.gov", "cancer.gov", "smokefree.gov", "cdc.gov", "nhs.uk", "unicef.org", "apa.org"];
const on = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`);

function allowed(q: Question, url: URL): boolean {
  if (url.protocol !== "https:" || url.username || url.password || url.port || !url.hostname.includes(".") || /^[\d.]+$/.test(url.hostname)) return false;
  if (q.topic === "phone_limits") return url.hostname === new URL(MANUALS[q.device]).hostname;
  return q.topic === "ideas" || TRUSTED.some((d) => on(url.hostname, d));
}

function input(q: Question, lang: Lang): string {
  const answer = `Answer in ${LANGS[lang].english}${lang === "hinglish" ? " in Roman letters" : ""}, in plain text, under 70 words.`;
  if (q.topic === "phone_limits") return `Search only site:${new URL(MANUALS[q.device]).hostname} for the current ${q.device} settings that limit time in an app. Give two short settings paths and cite the official pages. No other advice. ${answer}`;
  if (q.topic === "resources") return `Find introductory public information about ${SUBJECTS[q.subject]} from public health organisations: ${TRUSTED.join(", ")}. Say what each of two or three pages covers. No medical advice, no medicine names, no phone numbers. ${answer}`;
  return `Search the web for: ${q.query}. Give two or three practical starting points for a beginner in India, suitable for all ages. No medical advice, no phone numbers. ${answer}`;
}

/** Reads the documented response. Null when the answer is not backed by a source we accept. */
export function readResult(data: unknown, q: Question, lang: Lang = "hinglish"): ResearchResponse | null {
  const steps = (data as { steps?: unknown[] } | null)?.steps;
  if (!Array.isArray(steps)) return null;
  const sources = new Map<string, Source>();
  let text = "";
  let suggestions = "";
  for (const step of steps as Record<string, any>[]) {
    if (step?.type === "google_search_result") suggestions ||= String(step.result?.[0]?.search_suggestions ?? step.search_suggestions ?? "");
    if (step?.type !== "model_output") continue;
    for (const block of step.content ?? []) {
      if (block?.type !== "text" || typeof block.text !== "string") continue;
      text += block.text;
      for (const ref of block.annotations ?? []) {
        if (ref?.type !== "url_citation" || !URL.canParse(ref.url)) continue;
        const url = new URL(ref.url);
        if (!allowed(q, url)) return null; // part of the answer rests on a source we do not accept
        sources.set(url.href, { url: url.href, title: String(ref.title || url.hostname).slice(0, 120) });
      }
    }
  }
  text = text.trim();
  // Google asks that search suggestions are shown with every grounded answer.
  if (!text || text.length > 1500 || !sources.size || !suggestions || suggestions.length > 60_000) return null;
  // A phone number from the web could be wrong or a trap. Talab's own checked numbers are under Help.
  if (/(?:\p{Nd}[\s-]?){8,}|\b(call|dial|helpline)\b[^.]{0,30}\p{Nd}{3,}/iu.test(text)) return null;
  if (encourages(text, false, lang)) return null;
  return { text, sources: [...sources.values()].slice(0, 6), suggestions };
}

/** One attempt, no retries. Returns null when Gemini is unavailable or gave nothing trustworthy. */
export async function lookUp(q: Question, lang: Lang, signal: AbortSignal): Promise<ResearchResponse | null> {
  const url = `${base()}/v1beta/interactions`;
  await reserveCall("search");
  const res = await fetch(url, {
    method: "POST",
    cache: "no-store",
    signal: AbortSignal.any([signal, AbortSignal.timeout(20_000)]),
    headers: { "x-goog-api-key": process.env.GEMINI_API_KEY!.trim(), "Content-Type": "application/json", "Api-Revision": "2026-05-20" },
    body: JSON.stringify({
      model: process.env.GEMINI_MODEL?.trim() || "gemini-helium",
      input: input(q, lang),
      tools: [{ type: "google_search" }],
      generation_config: { thinking_level: "low", max_output_tokens: 2000 },
      store: false,
    }),
  });
  if (!res.ok) {
    console.error(`[talab] search failed: ${res.status}`);
    return null;
  }
  return readResult(await res.json(), q, lang);
}

