import { CatalogUnavailableError } from "@/app/catalog";
import { z } from "zod";
import { AgentError } from "./catalog";
import { CONTENT_SIGNAL, DISCOVERY_LINKS, SITE_ORIGIN } from "./site";

export const publicHeaders = {
  "Content-Signal": CONTENT_SIGNAL,
  "X-Content-Type-Options": "nosniff",
  Link: DISCOVERY_LINKS,
};

export function json(value: unknown, status = 200, headers: HeadersInit = {}) {
  const result = new Headers(publicHeaders);
  result.set("Cache-Control", "no-store");
  new Headers(headers).forEach((value, key) => result.set(key, value));
  return Response.json(value, { status, headers: result });
}

export function markdown(body: string, headers: HeadersInit = {}) {
  const result = new Headers(publicHeaders);
  result.set("Content-Type", "text/markdown; charset=utf-8");
  result.set("Cache-Control", "public, max-age=300");
  new Headers(headers).forEach((value, key) => result.set(key, value));
  return new Response(body, { headers: result });
}

export function problem(error: unknown) {
  let title = "Internal server error";
  let detail = "The request could not be completed.";
  let status = 500;
  if (error instanceof CatalogUnavailableError) {
    title = "Service unavailable";
    detail = error.message;
    status = 503;
  } else if (error instanceof AgentError) {
    title = "Invalid request";
    detail = error.message;
    status = error.status;
  } else if (error instanceof z.ZodError) {
    title = "Invalid request";
    detail = "Input does not match the documented schema.";
    status = 400;
  }
  return json({ type: "about:blank", title, status, detail }, status, {
    "Content-Type": "application/problem+json",
  });
}

export async function readJson(
  request: Request,
  limit = 32_768,
): Promise<unknown> {
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  ) {
    throw new AgentError(415, "Use Content-Type: application/json.");
  }
  if (Number(request.headers.get("content-length")) > limit)
    throw new AgentError(413, "Request body is too large.");
  const reader = request.body?.getReader();
  if (!reader) throw new AgentError(400, "A JSON body is required.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw new AgentError(413, "Request body is too large.");
      }
      chunks.push(chunk.value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new AgentError(400, "Request body must be valid UTF-8 JSON.");
  }
}

function publicOrigins() {
  const origins = [new URL(SITE_ORIGIN)];
  const configured = process.env.AGENT_PUBLIC_ORIGIN;
  const deployment = configured ? URL.parse(configured) : null;
  if (
    deployment?.protocol === "https:" &&
    deployment.href === `${deployment.origin}/`
  ) {
    origins.push(deployment);
  }
  return origins;
}

export function checkOrigin(
  request: Request,
  { requireKnownHost = false } = {},
) {
  const url = new URL(request.url);
  // Standalone builds can put the bind address in request.url. Host carries
  // the requested authority and must match an explicitly trusted destination.
  const host = (request.headers.get("host") ?? url.host).toLowerCase();
  const loopback = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(host);
  const localOrigin = loopback
    ? URL.parse(`${url.protocol}//${host}`)?.origin
    : undefined;
  const origins = publicOrigins();
  const allowedHost = origins.some(
    (allowed) =>
      host === allowed.host || (!allowed.port && host === `${allowed.host}:443`),
  );
  if (requireKnownHost && !localOrigin && !allowedHost) {
    throw new AgentError(403, "Unsupported host.");
  }

  const origin = request.headers.get("origin");
  if (
    origin !== null &&
    origin !== localOrigin &&
    !origins.some((allowed) => origin === allowed.origin)
  ) {
    throw new AgentError(403, "Cross-origin requests are not supported.");
  }
}
