import assert from "node:assert/strict";
import { createHash, createHmac, randomUUID } from "node:crypto";
import { after, test } from "node:test";
import { sampleProducts } from "../data/sample-products";
import { createCheckoutPreview, getCheckoutPreview } from "../lib/agents/commerce";
import { verifySandboxDocument } from "../lib/agents/signing";
import { configureTestIdentity } from "./identity";

const identity = configureTestIdentity();
const databaseUrl = process.env.DATABASE_URL;
delete process.env.DATABASE_URL;
after(() => {
  identity.restore();
  if (databaseUrl !== undefined) process.env.DATABASE_URL = databaseUrl;
});

test("an issued preview retains its names, prices and signature after a catalog edit or removal", async () => {
  const product = {
    ...sampleProducts[0],
    id: "checkout-fixture",
    name: "Robot 🤖",
    price: 12.34,
  };
  const selection = { items: [{ id: product.id, quantity: 2 }] };
  const countBefore = sampleProducts.length;
  sampleProducts.push(product);
  try {
    const preview = await createCheckoutPreview(selection);
    product.name = "Renamed";
    product.price = 4.56;
    assert.equal((await createCheckoutPreview(selection)).quote.total_amount, 912);
    assert.deepEqual(await getCheckoutPreview(preview.id), preview);
    sampleProducts.pop();
    assert.deepEqual(await getCheckoutPreview(preview.id), preview);
    assert.deepEqual(
      verifySandboxDocument(preview.signed_preview).quote,
      preview.quote,
    );
  } finally {
    sampleProducts.length = countBefore;
  }
});

test("legacy selection-only IDs read the pre-database catalog", async () => {
  const session = {
    version: 1,
    mode: "sandbox",
    nonce: randomUUID(),
    expires: Math.floor(Date.now() / 1000) + 900,
    items: [{ id: "miko", quantity: 2 }],
  };
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  const signature = createHmac("sha256", process.env.AGENT_SESSION_SECRET!)
    .update(payload)
    .digest("base64url");
  process.env.DATABASE_URL = "postgresql://unused.invalid/legacy-session-check";
  try {
    const preview = await getCheckoutPreview(`${payload}.${signature}`);
    assert.equal(preview.quote.total_amount, 69800);
    assert.equal(preview.quote.items[0].name, "Miko Mini");
  } finally {
    delete process.env.DATABASE_URL;
  }
});

test("twenty full-length product IDs yield a retrievable and verifiable preview", async () => {
  const rows = Array.from({ length: 20 }, (_, i) => ({
    ...sampleProducts[0],
    id: createHash("sha256").update(String(i)).digest("hex"),
    name: `倉庫用ロボット 🤖 Model ${i}`,
  }));
  const countBefore = sampleProducts.length;
  sampleProducts.push(...rows);
  try {
    const preview = await createCheckoutPreview({
      items: rows.map(({ id }) => ({ id, quantity: 99 })),
    });
    assert.ok(preview.id.length <= 4096);
    assert.deepEqual(await getCheckoutPreview(preview.id), preview);
    assert.deepEqual(
      verifySandboxDocument(preview.signed_preview).quote,
      preview.quote,
    );
  } finally {
    sampleProducts.length = countBefore;
  }
});

test("an oversized product name is rejected before issuing an unreadable preview", async () => {
  const product = { ...sampleProducts[0], id: "large-preview" };
  sampleProducts.push(product);
  try {
    const uncompressibleName = Array.from({ length: 100 }, (_, i) =>
      createHash("sha256").update(String(i)).digest("hex"),
    ).join("");
    for (const name of ["x".repeat(20_000), uncompressibleName]) {
      product.name = name;
      await assert.rejects(
        createCheckoutPreview({ items: [{ id: product.id, quantity: 1 }] }),
        { status: 422 },
      );
    }
  } finally {
    sampleProducts.pop();
  }
});
