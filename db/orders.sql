BEGIN;

CREATE TABLE IF NOT EXISTS shop_orders (
  id uuid PRIMARY KEY,
  request_key uuid UNIQUE NOT NULL,
  request_hash text NOT NULL,
  customer_name text NOT NULL,
  customer_email text NOT NULL,
  items jsonb NOT NULL,
  total_cents bigint NOT NULL CHECK (total_cents >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

COMMIT;
