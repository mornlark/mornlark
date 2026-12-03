import type { PricedProduct, Product } from "./products";

const campaignArt = new Set(["atlas", "cleanbot", "miko", "scout"]);
const artFiles = new Set([
  ...campaignArt,
  "drift-mini",
  "pane-s1",
  "pivot-arm",
  "relay-cart",
]);

export function campaignImagePath(art: string) {
  return campaignArt.has(art) ? `/showroom/${art}.webp` : null;
}

export function isPricedProduct(product: Product): product is PricedProduct {
  return product.kind !== "concept";
}

export function productImagePath(art: string) {
  return artFiles.has(art) ? `/robots/${art}.webp` : null;
}

export function productPath(id: string) {
  return `/products/${encodeURIComponent(id)}`;
}

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const dollarsAndCents = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export function formatPrice(cents: number) {
  return (cents % 100 === 0 ? dollars : dollarsAndCents).format(cents / 100);
}
