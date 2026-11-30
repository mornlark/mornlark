import { searchProducts } from "@/lib/agents/server-catalog";
import { json, problem } from "@/lib/agents/http";

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const maxPrice = params.get("maxPrice");
    return json(
      await searchProducts({
        query: params.get("q") ?? undefined,
        category: params.get("category") ?? undefined,
        sort: params.get("sort") ?? undefined,
        maxPrice: maxPrice === null ? undefined : Number(maxPrice),
      }),
    );
  } catch (error) {
    return problem(error);
  }
}
