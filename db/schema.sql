CREATE TABLE IF NOT EXISTS products (
  id varchar(64) PRIMARY KEY CHECK (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text NOT NULL CHECK (btrim(name) <> ''),
  tagline text NOT NULL,
  description text NOT NULL,
  category text NOT NULL CHECK (category IN ('Home & living', 'Companions', 'Work & industry')),
  price_cents integer NOT NULL CHECK (price_cents >= 0),
  original_price_cents integer CHECK (original_price_cents > price_cents),
  features text[] NOT NULL DEFAULT '{}' CHECK (
    (array_ndims(features) IS NULL OR array_ndims(features) = 1)
    AND array_position(features, NULL) IS NULL
  ),
  art text CHECK (art IN ('atlas', 'scout', 'cleanbot', 'miko')),
  sort_order integer NOT NULL DEFAULT 0
);
