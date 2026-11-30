import { readFile } from "node:fs/promises";
import { Client } from "pg";
import { sampleProducts } from "../data/sample-products";

async function setup() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("Set DATABASE_URL before running db:setup.");
  }

  const schema = await readFile(new URL("../db/schema.sql", import.meta.url), "utf8");
  const client = new Client({ connectionString, connectionTimeoutMillis: 5000 });
  await client.connect();
  try {
    await client.query("BEGIN");
    await client.query(schema);
    let inserted = 0;
    for (const [index, product] of sampleProducts.entries()) {
      const result = await client.query(
        `INSERT INTO products
          (id, name, tagline, description, category, price_cents, original_price_cents, features, art, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (id) DO NOTHING`,
        [
          product.id,
          product.name,
          product.tagline,
          product.description,
          product.category,
          Math.round(product.price * 100),
          product.originalPrice === undefined ? null : Math.round(product.originalPrice * 100),
          product.features,
          product.art,
          (index + 1) * 10,
        ],
      );
      inserted += result.rowCount ?? 0;
    }
    await client.query("COMMIT");
    console.log(`Product catalog ready. Inserted ${inserted} sample products.`);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    await client.end();
  }
}

setup().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
