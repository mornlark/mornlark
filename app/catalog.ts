export const categories = [
  "All robots",
  "Home & living",
  "Companions",
  "Work & industry",
] as const;

export type Category = (typeof categories)[number];
export type Product = {
  id: string;
  name: string;
  tagline: string;
  price: number;
  originalPrice?: number;
  category: Exclude<Category, "All robots">;
  art?: string;
  description: string;
  features: string[];
};

export class CatalogUnavailableError extends Error {
  constructor() {
    super("The product catalog is temporarily unavailable.");
  }
}

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  trailingZeroDisplay: "stripIfInteger",
});

export function money(amount: number) {
  return usd.format(amount);
}
