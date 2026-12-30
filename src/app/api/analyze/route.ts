import { analyze, AnalyzeError } from "@/lib/gemini";
import { AnalyzeBody, MAX_CHARS } from "@/lib/types";
import { verify, verifyFeasibility } from "@/lib/verify";

export const maxDuration = 100;

export async function POST(req: Request) {
  const body = AnalyzeBody.safeParse(await req.json().catch(() => null));
  if (!body.success) {
    return Response.json({ error: `Paste a request of up to ${MAX_CHARS} characters.` }, { status: 400 });
  }
  try {
    const { title, items, feasibility } = await analyze(body.data.sources);
    return Response.json({
      title,
      items: verify(items, body.data.sources),
      feasibility: verifyFeasibility(feasibility, body.data.sources),
    });
  } catch (e) {
    const err = e instanceof AnalyzeError ? e : new AnalyzeError("Something went wrong. Try again.", 500);
    return Response.json({ error: err.message }, { status: err.status });
  }
}
