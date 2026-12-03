import { NextRequest, NextResponse } from "next/server";

// Wildcard-only clients receive HTML. Agents opt in to Markdown with an
// explicit media range, respecting their relative preferences for HTML.
function prefersMarkdown(accept: string) {
  const quality = new Map<string, number>();
  for (const range of accept.toLowerCase().split(",")) {
    const [media, ...parameters] = range.split(";").map(value => value.trim());
    const weight = parameters.find(value => value.startsWith("q="));
    const q = weight === undefined ? 1 : Number(weight.slice(2));
    if (Number.isFinite(q) && q >= 0 && q <= 1) {
      quality.set(media, Math.max(q, quality.get(media) ?? 0));
    }
  }
  const markdown = quality.get("text/markdown") ?? 0;
  const html = quality.get("text/html") ?? quality.get("text/*") ?? quality.get("*/*") ?? 0;
  return markdown > 0 && markdown >= html;
}

export function proxy(request: NextRequest) {
  const readable = request.method === "GET" || request.method === "HEAD";
  const markdown = readable && !request.headers.has("rsc") &&
    prefersMarkdown(request.headers.get("accept") ?? "");
  const headers = new Headers(request.headers);
  headers.set("x-mornlark-format", markdown ? "markdown" : "html");
  const response = NextResponse.next({ request: { headers } });
  if (!readable) return response;
  const { pathname } = request.nextUrl;
  const markdownPath = pathname === "/" ? "/markdown" : "/markdown" + pathname;
  response.headers.append("Vary", "Accept");
  if (!markdown) {
    response.headers.append("Link", `<${markdownPath}>; rel="alternate"; type="text/markdown", </llms.txt>; rel="index"; type="text/plain"`);
  }
  return response;
}

export const config = { matcher: ["/", "/products/:id"] };
