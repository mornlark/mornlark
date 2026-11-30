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

INSERT INTO products (
  id, name, tagline, description, category, price_cents,
  original_price_cents, features, art, sort_order
) VALUES
  ('atlas', 'Atlas One', 'Humanoid assistance for the workplace.',
   'Make room for a more capable everyday. Atlas One brings thoughtful assistance to your workspace, with natural conversation, precise movement, and a personality that feels right at home.',
   'Work & industry', 249900, NULL,
   ARRAY['8-hour battery life', 'Natural voice control', 'Adaptive learning'], 'atlas', 10),
  ('scout', 'Scout', 'A four-legged companion for exploration.',
   'Curious by design. Scout is an adventurous four-legged companion with intelligent obstacle avoidance and a playful personality. Explore your world together, one little step at a time.',
   'Companions', 129900, NULL,
   ARRAY['All-terrain movement', 'Smart obstacle avoidance', '4-hour play time'], 'scout', 20),
  ('cleanbot', 'Cleanbot Pro', 'Vacuuming and mopping, handled together.',
   'Your floors, taken care of. Cleanbot Pro maps your space, finds the mess, and quietly gets to work. Smart vacuuming and mopping give you more time for the things that matter.',
   'Home & living', 64900, 79900,
   ARRAY['Vacuum + mop', 'Intelligent room mapping', 'Self-charging dock'], 'cleanbot', 30),
  ('miko', 'Miko Mini', 'A companion for your desk.',
   'A little spark of joy for your desk. Miko Mini is a curious companion that responds to your voice, helps you focus, and always has a friendly face waiting when you need a break.',
   'Companions', 34900, NULL,
   ARRAY['Expressive interactions', 'Focus + break reminders', 'USB-C charging'], 'miko', 40)
ON CONFLICT (id) DO NOTHING;

COMMIT;
