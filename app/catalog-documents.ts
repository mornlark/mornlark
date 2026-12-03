import { formatPrice, isPricedProduct, productPath } from "./catalog-format";
import type { Product } from "./products";
import { getShoppingPolicies } from "./shopping-policies";

function inline(value: string) {
  return value.replace(/\s+/g, " ").replace(/[\\`*_\[\]<>]/g, "\\$&");
}

export function catalogEntry(
  product: Product,
  origin: string,
  markdown = false,
) {
  const path = productPath(product.id);
  const url = origin + (markdown ? "/markdown" : "") + path;
  const offer = isPricedProduct(product)
    ? `${formatPrice(product.price_cents)} USD`
    : "Concept preview";
  return `- [${inline(product.name)}](<${url}>) — ${inline(product.category)}, ${offer}. ${inline(product.tagline)}`;
}

export function productMarkdown(product: Product, origin: string) {
  const lines = [
    `# ${inline(product.name)}`,
    "",
    inline(product.tagline),
    "",
    inline(product.description),
    "",
    `- Category: ${inline(product.category)}`,
  ];
  if (isPricedProduct(product)) {
    lines.push(
      `- SKU: ${inline(product.id)}`,
      `- Price: ${formatPrice(product.price_cents)} USD`,
    );
    if (
      product.original_price_cents !== null &&
      product.original_price_cents > product.price_cents
    ) {
      lines.push(
        `- Original price: ${formatPrice(product.original_price_cents)} USD`,
      );
    }
    if (product.availability) {
      lines.push(
        `- Availability: ${product.availability === "in_stock" ? "In stock" : "Out of stock"}`,
      );
    }
    const policies = getShoppingPolicies();
    if (policies.shipping)
      lines.push(`- Shipping: ${inline(policies.shipping)}`);
    if (policies.returns) lines.push(`- Returns: ${inline(policies.returns)}`);
  } else {
    lines.push("- Model status: Concept preview");
  }
  if (product.features.length) {
    lines.push(
      "",
      isPricedProduct(product) ? "## Features" : "## Design details",
      "",
      ...product.features.map((feature) => "- " + inline(feature)),
    );
  }
  lines.push("", `[View product](<${origin + productPath(product.id)}>)`);
  return lines.join("\n");
}

export function catalogUnavailable() {
  return new Response("The catalog is temporarily unavailable.\n", {
    status: 503,
    headers: {
      "Cache-Control": "no-store",
      "Retry-After": "60",
      Vary: "Accept",
    },
  });
}
