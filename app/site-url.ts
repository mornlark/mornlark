import { headers } from "next/headers";

export async function getSiteOrigin(): Promise<string> {
  if (process.env.SITE_URL) {
    const url = new URL(process.env.SITE_URL);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) {
      throw new Error("SITE_URL must be an HTTP or HTTPS site URL.");
    }
    return url.origin;
  }

  const request = await headers();
  const forwardedProto = request.get("x-forwarded-proto")?.split(",")[0].trim();
  const forwardedHost = request.get("x-forwarded-host")?.split(",")[0].trim();
  for (const host of [forwardedHost, request.get("host")]) {
    if (!host || /[\s/@\\?#%,]/.test(host)) continue;
    const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host);
    const protocol = forwardedProto === "https" || forwardedProto === "http"
      ? forwardedProto
      : local ? "http" : "https";
    const origin = `${protocol}://${host}`;
    if (URL.canParse(origin)) return new URL(origin).origin;
  }
  throw new Error("A valid Host header or SITE_URL is required.");
}
