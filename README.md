# Mornlark Robotics shop

Mornlark is a Next.js robot storefront with product pages, feature comparison, search, category filters, and a shopping bag saved on the shopper’s device. With PostgreSQL configured, checkout records an order request with a reference, contact details, quantities, and a snapshot of the accepted prices. Payment and fulfillment take place separately.

## Run locally

Use Node.js 24 and pnpm. The default lineup includes four priced robots and four concept previews. Without a database connection, the store supports browsing, comparison, and bag editing. Checkout becomes available when a database is configured.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the [local storefront](http://localhost:3000).

## Enable order requests

Set `DATABASE_URL` in the server environment, or use the standard PostgreSQL connection variables such as `PGHOST`, `PGDATABASE`, and `PGUSER`. Apply the schema with a migration account. The runtime account needs `SELECT` on `products` and `SELECT`, `INSERT` on `shop_orders`.

```sh
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/products.sql -f db/orders.sql
```

The seed preserves existing products on reruns. Edit live products in PostgreSQL. To change the catalog bundled for new installations and local previews, edit `db/catalog.json`, then run `node db/sync-seed.mjs`. Check that the SQL seed matches with `node db/sync-seed.mjs --check`.

The storefront also displays the designs in `db/concepts.json`. These previews have concept artwork and design details. They carry no price and stay outside the order database. A priced PostgreSQL product with the same ID takes precedence in the catalog.

Prices use integer US cents. Set `products.availability` to `in_stock` or `out_of_stock` when the status is known. Leave it null for unverified stock. Checkout rechecks prices and availability before recording an order. Retrying a submission with the same request key and order details returns the original reference.

## Make the catalog discoverable

Set `SITE_URL` to the public HTTPS origin of the store, for example `https://shop.example.com`. Canonical links, product imagery, and the sitemap use this origin. Local runs default to the request host. Set `SHOP_SHIPPING_POLICY` and `SHOP_RETURN_POLICY` to the store’s actual customer-facing terms to publish them on product pages and in Markdown.

| URL | What an agent can read |
| --- | --- |
| `/` | Server-rendered collection, product links, and a Schema.org item list |
| `/products/{id}` | Product description, features, price, optional stock status, and Product/Offer JSON-LD |
| `/sitemap.xml` | Canonical URLs for the storefront and every catalog product |
| `/robots.txt` | Crawl rules, search and AI-input content signals, and the sitemap location |
| `/llms.txt` | An index of Markdown catalog and product documents |

Send `Accept: text/markdown` to a storefront or product URL to get Markdown directly. The HTML also advertises explicit Markdown links for clients that cannot set headers. Both representations read the same catalog. For example, with the local server running:

```sh
curl -i -H 'Accept: text/markdown' http://localhost:3000/products/atlas
node scripts/check-storefront.mjs http://localhost:3000
```

On the deployed hostname, run Cloudflare’s Agent Readiness diagnostic and review AI crawler access policies for the storefront. Cloudflare rules and challenges apply before requests reach this application. The diagnostic measures the public site, including those edge settings. [Cloudflare’s shopping-agent guide](https://developers.cloudflare.com/use-cases/solutions/prepare-storefront-for-ai-agents/) · [Markdown for Agents](https://developers.cloudflare.com/fundamentals/reference/markdown-for-agents/)

## Google Tag Manager

The root layout loads web container `GTM-KPGHHWZQ` across the storefront. Bag and checkout interactions push `view_cart`, `add_to_cart`, `remove_from_cart`, and `begin_checkout` into `window.dataLayer`. Each event carries USD value and product line items. Names, email addresses, and order references stay in the checkout flow. Configure the corresponding tags and triggers in the container, then use Tag Assistant Preview to verify the published destination. [Google Tag Manager data layer](https://developers.google.com/tag-platform/tag-manager/datalayer)

## Build and deploy

```sh
pnpm build
```

The repository’s Dockerfile packages the standalone Next.js server as a non-root process on port 3000. Supply the database credential and site settings at runtime. The database must be reachable from the container.

```sh
docker build -t mornlark .
docker run --rm -p 3000:3000 -e DATABASE_URL -e SITE_URL -e SHOP_SHIPPING_POLICY -e SHOP_RETURN_POLICY mornlark
```

The existing Cloud Build pipeline builds the image, pushes it to Artifact Registry, and deploys the `mornlark` Cloud Run service. Configure the database connection as a runtime secret and `SITE_URL` as a service environment variable. Apply the schema before enabling order requests. See [cloudbuild.yaml](./cloudbuild.yaml) and [Dockerfile](./Dockerfile).
