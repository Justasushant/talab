import { requireCalls, turnLimit } from "@/lib/budget.ts";
import type { StatusResponse } from "@/lib/types.ts";

export const dynamic = "force-dynamic";

/** Says only whether each service can run. Never says why not, or how many calls are left. */
export async function GET() {
  const can = (needed: number, kind: "llm" | "search") => requireCalls(needed, kind).then(() => true, () => false);
  const [ai, search] = await Promise.all([can(3, "llm"), can(1, "search")]);
  return Response.json({ ai, search, turnLimit: turnLimit() } satisfies StatusResponse, { headers: { "Cache-Control": "no-store" } });
}
