import { randomUUID } from "node:crypto";
import { z } from "zod";
import { sampleProducts } from "@/data/sample-products";
import {
  AgentError,
  createCatalog,
  quoteFromLines,
  quoteInput,
  quoteLine,
} from "./catalog";
import { createQuote } from "./server-catalog";
import { sealSession, signSandboxDocument, unsealSession } from "./signing";
import { absoluteUrl } from "./site";

const sessionBase = z
  .object({
    mode: z.literal("sandbox"),
    nonce: z.string().uuid(),
    expires: z.number().int().positive(),
  })
  .strict();

const sessionSchema = z.discriminatedUnion("version", [
  sessionBase.extend({ version: z.literal(1), items: quoteInput.shape.items }),
  sessionBase.extend({
    version: z.literal(2),
    items: z.array(quoteLine).min(1).max(20),
  }),
]);

// Version 1 was issued before the database rollout, against the bundled catalog.
const legacyCatalog = createCatalog(async () => sampleProducts);

function preview(
  id: string,
  session: z.infer<typeof sessionSchema>,
  quote: Awaited<ReturnType<typeof createQuote>>,
) {
  return {
    id,
    mode: "sandbox",
    status: "not_ready_for_payment",
    currency: "usd",
    expires_at: new Date(session.expires * 1000).toISOString(),
    line_items: quote.items,
    totals: [
      { type: "subtotal", amount: quote.subtotal_amount },
      { type: "total", amount: quote.total_amount },
    ],
    quote,
    signed_preview: signSandboxDocument({
      quote,
      checkout_preview: id,
      exp: session.expires,
    }),
    continue_url: absoluteUrl("/#robots"),
    payment_execution: false,
    fulfillment_available: false,
    messages: [
      {
        type: "info",
        code: "sandbox_only",
        content:
          "This is an illustrative checkout preview. No payment can be collected and no order is placed.",
      },
    ],
  };
}

export async function createCheckoutPreview(input: unknown) {
  const quote = await createQuote(input);
  const session = {
    version: 2 as const,
    mode: "sandbox" as const,
    nonce: randomUUID(),
    expires: Math.floor(Date.now() / 1000) + 900,
    items: quote.items,
  };
  const id = sealSession(session);
  return preview(id, session, quote);
}

export async function getCheckoutPreview(id: string) {
  const session = sessionSchema.parse(unsealSession(id));
  if (session.expires <= Math.floor(Date.now() / 1000))
    throw new AgentError(410, "Checkout preview has expired.");
  const quote =
    session.version === 2
      ? quoteFromLines(session.items)
      : await legacyCatalog.createQuote({ items: session.items });
  return preview(id, session, quote);
}
