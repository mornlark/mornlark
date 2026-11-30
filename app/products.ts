import { Pool } from "pg";

type Product = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  category: string;
  price_cents: number;
  original_price_cents: number | null;
  features: string[];
};

const database = globalThis as typeof globalThis & { productPool?: Pool };

export async function getProducts() {
  database.productPool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 5000,
  });

  const { rows } = await database.productPool.query<Product>(`
    SELECT id, name, tagline, description, category, price_cents,
           original_price_cents, features
    FROM products
    ORDER BY sort_order, id
  `);
  return rows;
}
