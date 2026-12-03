import {
  catalogEntry,
  catalogUnavailable,
  productMarkdown,
} from "../../catalog-documents";
import { productPath } from "../../catalog-format";
import { getProducts, isCheckoutEnabled } from "../../products";
import { getSiteOrigin } from "../../site-url";
import { productSchema } from "../../structured-data";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ path?: string[] }> },
) {
  const { path = [] } = await context.params;
  const headers = new Headers({
    "Content-Type": "text/markdown; charset=utf-8",
    Vary: "Accept",
  });
  const missing = () =>
    new Response("# Page not found\n", { status: 404, headers });
  if (path.length && (path.length !== 2 || path[0] !== "products"))
    return missing();
  const products = await getProducts().catch(() => null);
  if (!products) return catalogUnavailable();
  const origin = await getSiteOrigin();
  let body: string;
  let canonical: string;
  let structuredData = "";
  if (path.length) {
    const product = products.find((item) => item.id === path[1]);
    if (!product) return missing();
    canonical = origin + productPath(product.id);
    body = productMarkdown(product, origin);
    structuredData =
      "\n```json\n" +
      JSON.stringify(productSchema(product, origin), null, 2) +
      "\n```\n";
  } else {
    canonical = origin + "/";
    body = [
      "# Mornlark Robotics",
      "",
      "## Robot catalog",
      "",
      ...products.map((product) => catalogEntry(product, origin)),
    ].join("\n");
  }
  const checkout = isCheckoutEnabled()
    ? "Checkout submits an order request. No payment is collected online."
    : "This catalog is a browse-only preview. Checkout is unavailable.";
  headers.set("Link", `<${canonical}>; rel="canonical", </llms.txt>; rel="index"; type="text/plain"`);
  return new Response(`${body}\n\n${checkout}\n${structuredData}`, { headers });
}
