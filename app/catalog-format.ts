const artFiles = new Set(["atlas", "cleanbot", "miko", "scout"]);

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
