import { Pool } from "pg";
import seedProducts from "../db/catalog.json";
import concepts from "../db/concepts.json";

type Model = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  category: string;
  original_price_cents: number | null;
  features: string[];
  art: string;
  availability?: "in_stock" | "out_of_stock" | null;
};

export type PricedProduct = Model & { kind?: "product"; price_cents: number };
export type Product =
  | PricedProduct
  | (Model & { kind: "concept"; price_cents: null });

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

async function getPricedCatalog(): Promise<PricedProduct[]> {
  if (!isCheckoutEnabled()) {
    return [...seedProducts].sort(
      (a, b) => a.sort_order - b.sort_order || a.id.localeCompare(b.id),
    );
  }
  // Reading the optional field from the row also supports catalogs awaiting migration.
  const { rows } = await getPool().query<PricedProduct>(`
    SELECT id, name, tagline, description, category, price_cents,
           original_price_cents, features, art,
           to_jsonb(p) ->> 'availability' AS availability
    FROM products AS p
    ORDER BY sort_order, id
  `);
  return rows;
}

export async function getProducts(): Promise<Product[]> {
  const catalog = await getPricedCatalog();
  const catalogIds = new Set(catalog.map((product) => product.id));
  const previews = concepts
    .filter((concept) => !catalogIds.has(concept.id))
    .map((concept) => ({
      ...concept,
      kind: "concept" as const,
      price_cents: null,
      original_price_cents: null,
    }));
  return [...catalog, ...previews];
}
