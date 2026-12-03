import { catalogEntry, catalogUnavailable } from "../catalog-documents";
import { getProducts } from "../products";
import { getSiteOrigin } from "../site-url";

export const dynamic = "force-dynamic";

export async function GET() {
  const products = await getProducts().catch(() => null);
  if (!products) return catalogUnavailable();
  const origin = await getSiteOrigin();
  const index = [
    "# Mornlark Robotics",
    "",
    "> A robot shop for work, home and companionship. Catalog prices are in US dollars.",
    "",
    "## Storefront",
    "",
    `- [Robot catalog](${origin}/markdown): Browse products, prices and categories.`,
    `- [Sitemap](${origin}/sitemap.xml): Canonical storefront and product URLs.`,
    "",
    "## Products",
    "",
    ...products.map((product) => catalogEntry(product, origin, true)),
    "",
    "The storefront and product URLs also support the Accept: text/markdown request header.",
    "",
  ];
  return new Response(index.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
