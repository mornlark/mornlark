import { connection } from "next/server";
import { homepageMarkdown } from "@/lib/agents/content";
import { markdown, problem } from "@/lib/agents/http";
import { listProducts } from "@/lib/products";

export async function GET() {
  await connection();
  try {
    return markdown(homepageMarkdown(await listProducts()), {
      "Cache-Control": "no-store",
      Vary: "Accept",
    });
  } catch (error) {
    return problem(error);
  }
}
