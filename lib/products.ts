import { Pool } from "pg";
import { CatalogUnavailableError, type Product } from "@/app/catalog";
import { sampleProducts } from "@/data/sample-products";

type ProductRow = Pick<
  Product,
  "id" | "name" | "tagline" | "description" | "category" | "features"
> & {
  price_cents: number;
  original_price_cents: number | null;
  art: string | null;
};

// Retain the pool across requests and development module reloads.
const pools = globalThis as typeof globalThis & { mornlarkCatalogPool?: Pool };

function catalogConnectionString(value: string) {
  if (
    process.env.K_SERVICE !== "mornlark-git" ||
    process.env.PGSSLMODE ||
    !/^postgres(?:ql)?:\/\//i.test(value)
  ) return value;

  const url = new URL(value);
  const host = url.searchParams.get("host") ?? decodeURIComponent(url.hostname);
  const hasTlsOptions = [...url.searchParams.keys()].some((key) => key.startsWith("ssl"));
  if (!host || host.startsWith("/") || hasTlsOptions) return value;

  // The private IP has no certificate hostname. Its dedicated CA identifies the instance.
  url.searchParams.set("uselibpqcompat", "true");
  url.searchParams.set("sslmode", "verify-ca");
  url.searchParams.set("sslrootcert", "/app/config/mornlark-cloud-sql-ca.crt");
  return url.toString();
}

function getPool(connectionString: string) {
  const options = { connectionString, connectionTimeoutMillis: 5000 };
  if (globalThis.navigator?.userAgent === "Cloudflare-Workers") {
    // Worker sockets belong to one request. Release the socket after its query.
    return new Pool({ ...options, maxUses: 1 });
  }

  if (!pools.mornlarkCatalogPool) {
    const pool = new Pool({
      ...options,
      connectionString: catalogConnectionString(connectionString),
      max: 5,
      allowExitOnIdle: true,
    });
    pool.on("error", (error: NodeJS.ErrnoException) => {
      console.error("Idle PostgreSQL catalog connection failed", error.code);
    });
    pools.mornlarkCatalogPool = pool;
  }
  return pools.mornlarkCatalogPool;
}

export async function listProducts(ids?: string[]): Promise<Product[]> {
  const url = process.env.DATABASE_URL;
  if (!url) {
    return ids
      ? sampleProducts.filter((product) => ids.includes(product.id))
      : sampleProducts;
  }

  try {
    const result = await getPool(url).query<ProductRow>(
      `SELECT id, name, tagline, description, category, price_cents,
              original_price_cents, features, art
         FROM products
         ${ids ? "WHERE id = ANY($1::text[])" : ""}
        ORDER BY sort_order, id`,
      ids ? [ids] : [],
    );
    return result.rows.map(
      ({ price_cents, original_price_cents, art, ...product }) => ({
        ...product,
        price: price_cents / 100,
        ...(original_price_cents !== null && { originalPrice: original_price_cents / 100 }),
        ...(art !== null && { art }),
      }),
    );
  } catch (error) {
    const { code } = error as NodeJS.ErrnoException;
    console.error("PostgreSQL catalog query failed", code);
    throw new CatalogUnavailableError();
  }
}
