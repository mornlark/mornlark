// Read-only smoke check for the deployed origin or a local test server.
import assert from "node:assert/strict";

const origin = new URL(process.argv[2] || "http://localhost:3000").origin;

async function request(path, accept) {
  const response = await fetch(new URL(path, origin), {
    headers: { Accept: accept },
    signal: AbortSignal.timeout(15000),
  });
  assert.equal(response.status, 200, `${path} requested as ${accept}`);
  assert.ok(
    response.headers.get("content-type")?.includes(accept),
    `${path} content type`,
  );
  return { response, body: await response.text() };
}

function schema(html) {
  const script = html.match(
    /<script\b[^>]*\btype="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/i,
  );
  assert.ok(script, "Expected server-rendered JSON-LD");
  return JSON.parse(script[1]);
}

const { body: home } = await request("/", "text/html");
const products = schema(home).mainEntity.itemListElement;
assert.ok(Array.isArray(products), "Expected a catalog ItemList");
const { body: robots } = await request("/robots.txt", "text/plain");
const { body: sitemap } = await request("/sitemap.xml", "application/xml");
const { body: index } = await request("/llms.txt", "text/plain");
assert.match(robots, /^Sitemap: .*\/sitemap\.xml$/m);
assert.match(index, /\/markdown/);

for (const { url, description } of products) {
  const path = new URL(url).pathname;
  const { response: htmlResponse, body } = await request(path, "text/html");
  const { response: mdResponse, body: markdown } = await request(
    path,
    "text/markdown",
  );
  for (const response of [htmlResponse, mdResponse]) {
    assert.match(response.headers.get("vary") || "", /\bAccept\b/i);
  }
  const htmlProduct = schema(body);
  const jsonBlock = markdown.match(/```json\n([\s\S]*?)\n```/);
  assert.ok(jsonBlock, `${path} Markdown product data`);
  assert.deepEqual(
    JSON.parse(jsonBlock[1]),
    htmlProduct,
    `${path} HTML/Markdown parity`,
  );
  assert.equal(htmlProduct["@type"], "Product");
  if (description === "Concept preview") {
    assert.equal(htmlProduct.additionalProperty?.name, "Model status");
    assert.equal(htmlProduct.additionalProperty?.value, "Concept preview");
    assert.equal(
      Object.hasOwn(htmlProduct, "offers"),
      false,
      `${path} concept has an offer`,
    );
    assert.match(body, /<title>[^<]*Concept preview/i);
    assert.match(markdown, /^- Model status: Concept preview$/m);
    assert.doesNotMatch(
      markdown,
      /^- (?:Price|Original price|Availability|Shipping|Returns):/m,
    );
    assert.ok(
      index
        .split("\n")
        .some(
          (line) =>
            line.includes(`/markdown${path}>`) &&
            line.includes("Concept preview"),
        ),
      `${path} concept in llms.txt`,
    );
  } else {
    assert.equal(htmlProduct.offers?.["@type"], "Offer");
    assert.equal(htmlProduct.offers.priceCurrency, "USD");
    assert.match(htmlProduct.offers.price, /^\d+\.\d{2}$/);
    assert.match(markdown, /^- Price: \$[\d,.]+ USD$/m);
  }
  assert.equal(htmlProduct.url, url);
  assert.ok(
    sitemap.includes(`<loc>${url.replaceAll("&", "&amp;")}</loc>`),
    `${path} in sitemap`,
  );
  assert.ok(index.includes(`/markdown${path}`), `${path} in llms.txt`);
}
console.log(
  `Verified discovery and HTML/Markdown parity for ${products.length} products at ${origin}.`,
);
