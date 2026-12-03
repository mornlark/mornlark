import { productPath } from "../catalog-format";
import { catalogUnavailable } from "../catalog-documents";
import { getProducts } from "../products";
import { getSiteOrigin } from "../site-url";

export const dynamic = "force-dynamic";

export async function GET() {
  const products = await getProducts().catch(() => null);
  if (!products) return catalogUnavailable();
  const origin = await getSiteOrigin();
  const paths = ["/", ...products.map((product) => productPath(product.id))];
  const entries = paths.map((path) => {
    const location = (origin + path)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    return `  <url><loc>${location}</loc></url>`;
  });
  return new Response(
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...entries,
      "</urlset>\n",
    ].join("\n"),
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
}
