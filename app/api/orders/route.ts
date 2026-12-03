import { createHash, randomUUID } from "node:crypto";
import { getPool, isCheckoutEnabled } from "../../products";

type Item = { id: string; quantity: number; price: number };

function error(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

function validItem(item: Item) {
  return (
    item &&
    typeof item.id === "string" &&
    item.id.length > 0 &&
    item.id.length <= 256 &&
    Number.isInteger(item.quantity) &&
    item.quantity >= 1 &&
    item.quantity <= 99 &&
    Number.isSafeInteger(item.price) &&
    item.price >= 0
  );
}

export async function POST(request: Request) {
  if (!isCheckoutEnabled()) {
    return error("Checkout is unavailable in this catalog preview.", 503);
  }
  const data = await request.json().catch(() => null);
  const name = typeof data?.name === "string" ? data.name.trim() : "";
  const email = typeof data?.email === "string" ? data.email.trim() : "";
  const items: Item[] = data?.items;
  const key = data?.requestKey;
  if (
    !name ||
    name.length > 120 ||
    email.length > 254 ||
    !/^\S+@\S+\.\S+$/.test(email)
  ) {
    return error("Enter your name and a valid email address.", 400);
  }
  if (
    typeof key !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      key,
    )
  ) {
    return error("Please reopen checkout and try again.", 400);
  }
  if (
    !Array.isArray(items) ||
    !items.length ||
    items.length > 100 ||
    !items.every(validItem) ||
    new Set(items.map((i) => i.id)).size !== items.length
  ) {
    return error("Review the items in your bag.", 400);
  }
  const ordered = items
    .map(({ id, price, quantity }) => ({ id, price, quantity }))
    .sort((a, b) => a.id.localeCompare(b.id));
  const hash = createHash("sha256")
    .update(JSON.stringify([name, email, ordered]))
    .digest("hex");
  try {
    const client = await getPool().connect();
    try {
      await client.query("BEGIN");
      // Serialize retries of a single checkout, including simultaneous submissions.
      await client.query(
        "SELECT pg_advisory_xact_lock(hashtextextended($1, 0))",
        [key],
      );
      const previous = await client.query(
        "SELECT id, request_hash, total_cents FROM shop_orders WHERE request_key = $1",
        [key],
      );
      if (previous.rowCount) {
        await client.query("COMMIT");
        const order = previous.rows[0];
        return order.request_hash === hash
          ? Response.json({ id: order.id, total: Number(order.total_cents) })
          : error(
              "The order details have changed. Reopen checkout to start again.",
              409,
            );
      }
      const catalog = await client.query(
        `SELECT id, name, price_cents, to_jsonb(p) ->> 'availability' AS availability
         FROM products AS p WHERE id = ANY($1::text[])`,
        [ordered.map((i) => i.id)],
      );
      const soldOut = catalog.rows.find(
        (product) => product.availability === "out_of_stock",
      );
      if (soldOut) {
        await client.query("ROLLBACK");
        return error(
          `${soldOut.name} is out of stock. Remove it from your bag to continue.`,
          409,
        );
      }
      const products = new Map(catalog.rows.map((row) => [row.id, row]));
      if (ordered.some((i) => products.get(i.id)?.price_cents !== i.price)) {
        await client.query("ROLLBACK");
        return error(
          "The catalog has changed. Refresh the shop and review your bag.",
          409,
        );
      }
      const lines = ordered.map((i) => ({
        id: i.id,
        name: products.get(i.id).name,
        quantity: i.quantity,
        price_cents: products.get(i.id).price_cents,
      }));
      const total = lines.reduce(
        (sum, i) => sum + i.price_cents * i.quantity,
        0,
      );
      const id = randomUUID();
      await client.query(
        "INSERT INTO shop_orders (id, request_key, request_hash, customer_name, customer_email, items, total_cents) VALUES ($1,$2,$3,$4,$5,$6,$7)",
        [id, key, hash, name, email, JSON.stringify(lines), total],
      );
      await client.query("COMMIT");
      return Response.json({ id, total }, { status: 201 });
    } catch (err) {
      await client.query("ROLLBACK").catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  } catch {
    return error("We couldn’t confirm your order. Please try again.", 503);
  }
}
