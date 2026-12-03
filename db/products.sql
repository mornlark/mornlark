BEGIN;

CREATE TABLE IF NOT EXISTS products (
  id text PRIMARY KEY,
  name text NOT NULL,
  tagline text NOT NULL,
  description text NOT NULL,
  category text NOT NULL,
  price_cents integer NOT NULL CHECK (price_cents >= 0),
  original_price_cents integer CHECK (original_price_cents >= 0),
  features text[] NOT NULL,
  art text NOT NULL,
  sort_order integer NOT NULL
);

ALTER TABLE products ADD COLUMN IF NOT EXISTS availability text
  CHECK (availability IN ('in_stock', 'out_of_stock'));

-- Seed data generated from catalog.json by node db/sync-seed.mjs.
INSERT INTO products (id, name, tagline, description, category, price_cents,
                      original_price_cents, features, art, sort_order)
SELECT id, name, tagline, description, category, price_cents,
       original_price_cents, features, art, sort_order
FROM jsonb_populate_recordset(NULL::products, $catalog$
[
  {
    "id": "atlas",
    "name": "Atlas One",
    "tagline": "Humanoid assistance for the workplace.",
    "description": "Make room for a more capable everyday. Atlas One brings thoughtful assistance to your workspace, with natural conversation, precise movement, and a personality that feels right at home.",
    "category": "Work & industry",
    "price_cents": 249900,
    "original_price_cents": null,
    "features": [
      "8-hour battery life",
      "Natural voice control",
      "Adaptive learning"
    ],
    "art": "atlas",
    "sort_order": 10
  },
  {
    "id": "scout",
    "name": "Scout",
    "tagline": "A four-legged companion for exploration.",
    "description": "Curious by design. Scout is an adventurous four-legged companion with intelligent obstacle avoidance and a playful personality. Explore your world together, one little step at a time.",
    "category": "Companions",
    "price_cents": 129900,
    "original_price_cents": null,
    "features": [
      "All-terrain movement",
      "Smart obstacle avoidance",
      "4-hour play time"
    ],
    "art": "scout",
    "sort_order": 20
  },
  {
    "id": "cleanbot",
    "name": "Cleanbot Pro",
    "tagline": "Vacuuming and mopping, handled together.",
    "description": "Your floors, taken care of. Cleanbot Pro maps your space, finds the mess, and quietly gets to work. Smart vacuuming and mopping give you more time for the things that matter.",
    "category": "Home & living",
    "price_cents": 64900,
    "original_price_cents": 79900,
    "features": [
      "Vacuum + mop",
      "Intelligent room mapping",
      "Self-charging dock"
    ],
    "art": "cleanbot",
    "sort_order": 30
  },
  {
    "id": "miko",
    "name": "Miko Mini",
    "tagline": "A companion for your desk.",
    "description": "A little spark of joy for your desk. Miko Mini is a curious companion that responds to your voice, helps you focus, and always has a friendly face waiting when you need a break.",
    "category": "Companions",
    "price_cents": 34900,
    "original_price_cents": null,
    "features": [
      "Expressive interactions",
      "Focus + break reminders",
      "USB-C charging"
    ],
    "art": "miko",
    "sort_order": 40
  }
]
$catalog$::jsonb)
ON CONFLICT (id) DO NOTHING;

COMMIT;
