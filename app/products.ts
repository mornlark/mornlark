import { Pool } from "pg";
import seedProducts from "../db/catalog.json";

export type Product = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  category: string;
  price_cents: number;
  original_price_cents: number | null;
  features: string[];
  art: string;
  availability?: "in_stock" | "out_of_stock" | null;
};

const database = globalThis as typeof globalThis & { productPool?: Pool };

export function isCheckoutEnabled() {
  return Boolean(
    process.env.DATABASE_URL ||
      process.env.PGHOST ||
      process.env.PGPORT ||
      process.env.PGDATABASE ||
      process.env.PGUSER ||
      process.env.PGPASSWORD,
  );
}

export function getPool() {
  database.productPool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 5000,
  });
  return database.productPool;
}

export async function getProducts(): Promise<Product[]> {
  if (!isCheckoutEnabled()) {
    return [...seedProducts].sort(
      (a, b) => a.sort_order - b.sort_order || a.id.localeCompare(b.id),
    );
  }
  // Reading the optional field from the row also supports catalogs awaiting migration.
  const { rows } = await getPool().query<Product>(`
    SELECT id, name, tagline, description, category, price_cents,
           original_price_cents, features, art,
           to_jsonb(p) ->> 'availability' AS availability
    FROM products AS p
    ORDER BY sort_order, id
  `);
  return rows;
}
