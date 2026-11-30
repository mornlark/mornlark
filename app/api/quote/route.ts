import { createQuote } from "@/lib/agents/server-catalog";
import { checkOrigin, json, problem, readJson } from "@/lib/agents/http";
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    return json(await createQuote(await readJson(request)));
  } catch (error) {
    return problem(error);
  }
}
