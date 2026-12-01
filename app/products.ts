import { Pool } from "pg";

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
};

const database = globalThis as typeof globalThis & { productPool?: Pool };

export function getPool() {
  database.productPool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 5000,
  });
  return database.productPool;
}

export async function getProducts() {
  const { rows } = await getPool().query<Product>(`
    SELECT id, name, tagline, description, category, price_cents,
           original_price_cents, features, art
    FROM products
    ORDER BY sort_order, id
  `);
  return rows;
}
