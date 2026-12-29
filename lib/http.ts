import { BudgetError, requireCalls, withinRate } from "./budget.ts";
import { SarvamError } from "./sarvam.ts";

const STATUS = { credits: 402, auth: 502, rate_limit: 429, timeout: 504, bad_request: 502, upstream: 502 } as const;

export const fail = (code: string, status: number) => Response.json({ error: code }, { status });

/** Logs the provider's status only. Never request bodies, transcripts or replies. */
export function errorCode(step: string, err: unknown): { code: string; status: number } {
  if (err instanceof SarvamError) {
    console.error(`[talab] ${step} failed: ${err.message}`);
    return { code: err.kind, status: STATUS[err.kind] };
  }
  if (err instanceof BudgetError) {
    console.error(`[talab] ${step} refused: ${err.reason}`);
    return err.reason === "budget" ? { code: "credits", status: 402 } : { code: "local_only", status: 503 };
  }
  console.error(`[talab] ${step} failed: ${err instanceof Error ? err.name : "unknown"}`);
  return { code: "upstream", status: 502 };
}

/** Stops other websites from spending credits through a visitor's browser. */
const crossSite = (req: Request) => {
  const site = req.headers.get("sec-fetch-site");
  if (site !== null) return site !== "same-origin";
  // Old browsers do not send that header. Anything that is not a browser sends neither.
  const origin = req.headers.get("origin");
  return origin !== null && URL.parse(origin)?.host !== (req.headers.get("x-forwarded-host") ?? req.headers.get("host"));
};

/** The body, or null when it is larger than allowed. Counted while it arrives, because a length header can be missing or wrong. */
export async function readLimited(req: Request, max: number): Promise<Response | null> {
  if (Number(req.headers.get("content-length") ?? 0) > max) return null;
  const parts: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  if (req.body) for await (const part of req.body as unknown as AsyncIterable<Uint8Array<ArrayBuffer>>) {
    if ((size += part.length) > max) return null;
    parts.push(part);
  }
  return new Response(new Blob(parts), { headers: { "Content-Type": req.headers.get("content-type") ?? "" } });
}

/** Runs before any body is read. `needed` is how many paid calls the rest of the turn takes. */
export async function guard(req: Request, step: string, needed: number, kind: "llm" | "search" = "llm"): Promise<Response | null> {
  if (crossSite(req)) return fail("forbidden", 403);
  try {
    if (!(await withinRate(req))) {
      console.error(`[talab] ${step} refused: more than RATE_LIMIT_PER_MINUTE`);
      return fail("rate_limit", 429);
    }
    await requireCalls(needed, kind);
    return null;
  } catch (err) {
    const { code, status } = errorCode(step, err);
    return fail(code, status);
  }
}
