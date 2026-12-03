import { getSiteOrigin } from "../site-url";

export const dynamic = "force-dynamic";

export async function GET() {
  // The specific AI search crawlers and the wildcard share one policy.
  const rules = [
    "User-agent: *",
    "User-agent: OAI-SearchBot",
    "User-agent: Claude-SearchBot",
    "User-agent: PerplexityBot",
    "Allow: /",
    "Disallow: /api/orders",
    "Content-Signal: search=yes, ai-input=yes",
    "",
    `Sitemap: ${await getSiteOrigin()}/sitemap.xml`,
    "",
  ];
  return new Response(rules.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
