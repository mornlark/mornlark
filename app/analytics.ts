import type { PricedProduct } from "./products";

export const containerId = "GTM-KPGHHWZQ";

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

type ShoppingEvent =
  | "add_to_cart"
  | "remove_from_cart"
  | "view_cart"
  | "begin_checkout";

export function trackItems(
  event: ShoppingEvent,
  lines: { product: PricedProduct; quantity: number }[],
) {
  const layer = (window.dataLayer ??= []);
  const totalCents = lines.reduce(
    (sum, { product, quantity }) => sum + product.price_cents * quantity,
    0,
  );
  layer.push({ ecommerce: null });
  layer.push({
    event,
    ecommerce: {
      currency: "USD",
      value: totalCents / 100,
      items: lines.map(({ product, quantity }) => ({
        item_id: product.id,
        item_name: product.name,
        item_category: product.category,
        price: product.price_cents / 100,
        quantity,
      })),
    },
  });
}
