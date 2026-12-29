// The only file that talks to Sarvam. Server-side only: never import from a client component.
// Parameters checked against https://docs.sarvam.ai/openapi/apis.json (Dec 2026).
import { reserveCall } from "./budget.ts";
import { LANGS, type Lang } from "./lang.ts";

// Tests may point at a fake server, but only on this machine.
function base() {
  const test = process.env.SARVAM_TEST_BASE_URL;
  if (!test) return "https://api.sarvam.ai";
  if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(test)) throw new Error("SARVAM_TEST_BASE_URL must be http://127.0.0.1:<port>");
  return test;
}
export const MODELS = {
  stt: "saaras:v4",
  llm: "sarvam-105b-conversations",
  tts: "bulbul:v4-flash",
} as const;
export const SAMPLE_RATE = 24000;

export type ErrorKind = "credits" | "auth" | "rate_limit" | "timeout" | "bad_request" | "upstream";

export class SarvamError extends Error {
  kind: ErrorKind;
  status: number;
  constructor(kind: ErrorKind, status: number, detail = "") {
    super(`${kind} (${status}) ${detail}`.trim());
    this.kind = kind;
    this.status = status;
  }
}

function kindOf(status: number): ErrorKind {
  if (status === 402) return "credits";
  if (status === 401 || status === 403) return "auth";
  if (status === 429 || status === 503) return "rate_limit";
  if (status >= 400 && status < 500) return "bad_request";
  return "upstream";
}

// One attempt, no retries: a retry is another paid call.
async function call(kind: "stt" | "llm" | "tts", path: string, init: RequestInit, timeoutMs: number, signal?: AbortSignal) {
  signal?.throwIfAborted(); // the user already cancelled
  const url = base() + path;
  await reserveCall(kind);
  const timeout = AbortSignal.timeout(timeoutMs);
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: { ...init.headers, "api-subscription-key": process.env.SARVAM_API_KEY! },
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      cache: "no-store",
    });
  } catch {
    throw new SarvamError(timeout.aborted ? "timeout" : "upstream", 0);
  }
  if (!res.ok) {
    // Keep only the provider's error code. Its message can echo user text.
    const body = await res.json().catch(() => null);
    throw new SarvamError(kindOf(res.status), res.status, String(body?.error?.code ?? ""));
  }
  return res;
}

/** A body that breaks off half-way is reported like any other failure. */
export const asSarvamError = (err: unknown) =>
  err instanceof SarvamError || (err instanceof Error && err.name === "BudgetError") ? err : new SarvamError(err instanceof Error && err.name === "TimeoutError" ? "timeout" : "upstream", 0);

// Codemix output writes Hindi words in Devanagari, so the terms are in Devanagari too.
const KEYTERMS = ["खैनी", "गुटखा", "बीड़ी", "ज़र्दा", "तंबाकू", "पान मसाला", "तलब", "cigarette", "scrolling", "gaming", "shopping", "शराब", "मीठा"];

export type Transcript = { text: string; code: unknown; probability: unknown };

/** With no language given, Sarvam works it out and says which one it heard. */
export async function transcribe(
  audio: Blob,
  filename: string,
  opts: { signal?: AbortSignal; keyterms?: boolean; lang?: Lang | null } = {},
): Promise<Transcript> {
  const form = new FormData();
  form.append("file", audio, filename);
  form.append("model", MODELS.stt);
  form.append("mode", "codemix");
  form.append("language_code", opts.lang ? LANGS[opts.lang].code : "unknown");
  // The terms are Hindi, so they would only mislead a fixed regional language.
  if (opts.keyterms !== false && (!opts.lang || LANGS[opts.lang].code === "hi-IN")) form.append("keyterms", JSON.stringify(KEYTERMS));
  const res = await call("stt", "/speech-to-text", { method: "POST", body: form }, 20_000, opts.signal);
  const data = await res.json();
  return {
    text: typeof data.transcript === "string" ? data.transcript.trim() : "",
    code: data.language_code,
    probability: data.language_probability,
  };
}

export type Message = { role: "system" | "user" | "assistant"; content: string };

/** The reply as it is being written, piece by piece. */
export async function* chatStream(messages: Message[], schema: { name: string; schema: object }, signal?: AbortSignal): AsyncGenerator<string> {
  const res = await call(
    "llm",
    "/v2/chat/completions",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: MODELS.llm,
        messages,
        temperature: 0.6,
        max_tokens: 700,
        stream: true,
        response_format: { type: "json_schema", json_schema: { ...schema, strict: true } },
      }),
    },
    25_000,
    signal,
  );
  if (!res.body) throw new SarvamError("upstream", res.status, "empty body");
  const decoder = new TextDecoder();
  let buffer = "";
  for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
    buffer += decoder.decode(chunk, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop()!;
    for (const line of lines) {
      const data = line.startsWith("data:") ? line.slice(5).trim() : "";
      if (data === "[DONE]") return;
      if (!data) continue;
      const event = JSON.parse(data);
      if (event.error) throw new SarvamError("upstream", 200, String(event.error.code ?? ""));
      const text = event.choices?.[0]?.delta?.content;
      if (typeof text === "string" && text) yield text;
    }
  }
}

/** Raw 16-bit little-endian mono PCM, delivered while Sarvam is still synthesizing. */
export async function speakStream(
  text: string,
  lang: Lang,
  signal?: AbortSignal,
): Promise<ReadableStream<Uint8Array>> {
  const res = await call(
    "tts",
    "/text-to-speech/stream",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        model: MODELS.tts,
        speaker: LANGS[lang].speaker,
        language_code: LANGS[lang].code,
        speech_sample_rate: SAMPLE_RATE,
        output_audio_codec: "linear16",
      }),
    },
    30_000,
    signal,
  );
  if (!res.body) throw new SarvamError("upstream", res.status, "empty body");
  return res.body;
}
