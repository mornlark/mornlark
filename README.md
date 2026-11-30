# MornLark

A robot shopping storefront built with Next.js 16, React 19, and TypeScript. The design uses an editorial catalog layout, Geist typography, restrained green accents, and local robot imagery.

## Run locally

```sh
npm ci
npm run dev
```

Open http://localhost:3000. With `DATABASE_URL` unset, the app displays four sample robots. For a production check:

```sh
npm run build
npm run start
```

## Deploy to Google Cloud Run

Once the Dockerfile is on GitHub, open **Cloud Run → Connect repository** and select **Cloud Build**. Choose `mornlark/mornlark`, set the branch to `^main$`, and select **Dockerfile** with source location `/Dockerfile`. Choose your region and select **Allow public access** for a public storefront. The console creates the trigger. Each push to `main` runs lint, the agent and payment tests, and the production build before Cloud Run deploys the image. [Cloud Run continuous deployment guide](https://docs.cloud.google.com/run/docs/continuous-deployment)

The container listens on Cloud Run's `PORT` (default `8080`). Open `/api/health` on the service URL to verify a revision. It serves the sample catalog by default. For the PostgreSQL catalog, set `DATABASE_URL` as a runtime secret after initializing the database as described below.

The `mornlark-git` service connects to Cloud SQL over TLS using the instance's dedicated public CA in `config/mornlark-cloud-sql-ca.crt`. When rotating that CA, include both the current and upcoming CA certificates in this file and deploy the image before switching the database certificate. Explicit TLS settings in `DATABASE_URL` or `PGSSLMODE` take precedence.

To use MCP and browser agent requests on the Cloud Run service URL, set the runtime environment variable `AGENT_PUBLIC_ORIGIN` to the service's HTTPS origin (for example, `https://your-service.run.app`). The canonical `https://mornlark.com` origin is supported by default. If you use a reverse proxy, preserve the public `Host` header when forwarding requests.

## Connect the product catalog to PostgreSQL

Create a PostgreSQL database for MornLark, or use an existing database with a dedicated catalog schema on its search path. Set `DATABASE_URL` in `.env.local` to its connection string. For example, a local database might use the following setting with your own username and password.

```dotenv
DATABASE_URL=postgresql://username:password@localhost:5432/mornlark
```

With the npm dependencies installed, run:

```sh
npm run db:setup
npm run dev
```

The setup command creates the `products` table and inserts four sample robots in one transaction. Running it again adds missing sample IDs and preserves edits to existing rows. For an initially empty catalog, apply [the schema](db/schema.sql) with your SQL client instead. Setup needs table creation and insert permissions. The running app only reads products.

Visit [the storefront](http://localhost:3000) or [the JSON catalog](http://localhost:3000/api/products). To try a change, run the following SQL in your database and refresh either page:

```sql
UPDATE products SET price_cents = 32999 WHERE id = 'miko';
```

Prices use integer USD cents (`32999` displays as $329.99). Featured order uses `sort_order`, then `id`. A new row needs an ID, name, tagline, description, category, and price. The supported categories are `Home & living`, `Companions`, and `Work & industry`. The optional `art` column selects one of the four bundled robot photos.

Set the same server-side environment variable on your host when deploying, using the provider's connection string and TLS settings. The storefront, Markdown catalog, product API, agent tools, and quote previews use the configured table. An empty table displays an empty catalog. A connection failure reports an unavailable catalog.

On Node.js the app reuses a small connection pool. On Cloudflare Workers it closes each connection after the query to respect the lifetime of a Worker request. [Cloudflare connection lifecycle](https://developers.cloudflare.com/hyperdrive/concepts/connection-lifecycle/)

## Storefront

- Four sample robots with product details and specifications.
- Category filtering, text search, maximum-price filtering, and price sorting.
- Saved favorites and a shopping bag persisted in browser local storage.
- Quantity controls, item removal, calculated totals, and a robot match finder.
- Responsive layouts, keyboard-accessible dialogs, focus indicators, and reduced-motion support.
- A clearly labeled demo checkout that validates the form and completes a local preview order.

The catalog is illustrative. Checkout does not process payments or create fulfillment orders. Form details are neither sent to a server nor stored. Cart and favorites use this browser only.

## Editing

- `db/schema.sql`: PostgreSQL product columns and constraints.
- `data/sample-products.ts`: initial seed and demo products.
- `lib/products.ts`: server-side product reads.
- `app/catalog.ts`: shared product types, categories, and price formatting.
- `app/storefront.tsx`: browsing and shopping interactions.
- `app/globals.css`: responsive layout and styling.
- `app/tokens.css`: shared color, typography, spacing, and control tokens.
- `app/base.css`: foundational styles and accessibility defaults.
- `app/layout.tsx`: page metadata and fonts.
- `app/sitemap.ts`: canonical public page URLs, generated as `/sitemap.xml` at build time.
- `app/robots.txt`: crawler rules and the sitemap reference.
- `public/images/robot-hero.webp`: featured robot photograph.
- `public/images/robot-collection.webp`: four product photographs arranged in equal quadrants and displayed as a CSS image sprite.

The images are compressed WebP files, served locally without an external image service. Image generation prompts and provenance are in [docs/image-prompts.md](docs/image-prompts.md).

## Design approach

The redesign follows [Hallmark](https://github.com/Nutlope/hallmark) v2 while retaining MornLark's name, green accent, imagery, and shopping interactions. Product names, prices, and specifications lead the catalog. Sample customer ratings and unverified popularity badges are omitted, and illustrative products and policies are identified as previews.

Design decisions and copy changes are recorded in `.hallmark/`. Local before-and-after captures are available in `.hallmark/compare.html` after running Hallmark's browser checks; generated screenshots and inventories are ignored by Git.

Cart and favorites are restored from browser storage after hydration. That existing behavior has a narrowly documented lint exception so the server and initial browser render stay consistent.

## Sitemap maintenance

The storefront currently has one public page, `https://mornlark.com/`. When publishing or removing a public page, update `app/sitemap.ts` in the same change and rebuild and deploy the site. Use each page's canonical HTTPS URL. Catalog edits keep the same home page URL, so they do not require new sitemap entries.

After deployment, verify `/sitemap.xml` returns HTTP 200 with XML and `/robots.txt` includes `Sitemap: https://mornlark.com/sitemap.xml`. Run the discoverability scan:

```sh
curl https://isitagentready.com/api/scan \
  -H 'Content-Type: application/json' \
  --data '{"url":"https://mornlark.com"}'
```

Confirm `checks.discoverability.sitemap.status` is `"pass"`.

## Agent access

Request the homepage with `Accept: text/markdown` for clean catalog text. Browser requests receive HTML. The homepage links to the API catalog, OpenAPI document, agent documentation, and `auth.md`. Robots content preferences allow search and agent input and decline AI training.

The public catalog and quote API share the storefront's product data. MCP Streamable HTTP at `/mcp` exposes three tools, a catalog resource, and a comparison prompt. A2A at `/a2a` supports structured catalog and quote messages. Native WebMCP browsers receive five tools on page load, with abort cleanup when the storefront unmounts.

Discovery documents are served under `/.well-known/` for API catalog, A2A, skills with SHA-256 digests, MCP, Web Bot Auth, ACP, and UCP. The current MCP Server Card is also at `/mcp/server-card`. Read `/docs/agents.md` and `/openapi.json` for exact schemas, headers, and protocol versions. Public access is anonymous; no OAuth issuer or customer account is fabricated.

Commerce is a sandbox. ACP advertises catalog and checkout previews, and UCP advertises a custom catalog capability. The A2A card declares an AP2 merchant extension with payment execution disabled. These are discovery and preview integrations, not a complete production ACP/AP2 payment implementation. Checkout completion always returns HTTP 409. MPP and x402 protect separate test resources when explicitly enabled; neither places an order or supports mainnet payments.

### Signing and test configuration

Use Node.js 22 or newer. On a fresh checkout, generate a local identity:

```sh
npm run agents:keys
```

This writes an ignored, mode-0600 `.env.local` containing an Ed25519 private key, public JWKS, sandbox session and MPP secrets, and an unfunded test wallet. It refuses to overwrite existing configuration and leaves test payments disabled. It does not change the tracked public key directory. Do not commit `.env.local` or private wallet keys.

For hosting, configure `AGENT_SIGNING_PRIVATE_KEY`, its matching `AGENT_SIGNING_PUBLIC_JWKS`, and `AGENT_SESSION_SECRET` as encrypted environment settings. The private key uses base64 PKCS#8 DER; public key IDs use RFC 7638 SHA-256 thumbprints. Without a public override, the directory serves `config/agent-public-keys.json`; an unrelated private key is rejected. Rotate by retaining old public keys during the 60-second request-signature lifetime and 15-minute preview lifetime, then remove them. Keep the session secret stable for active previews.

Signed outbound GET requests can be sent with `npm run agents:fetch -- https://example.com/resource`. Server code can use `agentFetch` from `lib/agents/signing.ts`, including requests with bodies. Requests bind method, destination, agent identity, expiry, nonce, and body digest. Redirects are rejected.

`.env.example` lists all deployment settings. `AGENT_ENABLE_TEST_PAYMENTS=1` requires an explicit test recipient and enables only Tempo Moderato MPP and Base Sepolia x402. MPP also needs `MPP_SECRET_KEY`; x402 uses the configured HTTPS facilitator. Keep both routes disabled on multi-instance hosting until MPP has a shared replay store. Test wallet secrets stay local; the application only needs public recipient addresses. Real commerce still needs a merchant processor, mandate validation, durable orders, and fulfillment.

### Agent checks

```sh
npm run test:agents
npm run lint
npx tsc --noEmit
npm run build -- --webpack
```

Run the HTTP suite against a server using the four unmodified sample products. For a local check, start `DATABASE_URL= npm run dev -- --webpack --port 3100` and run `npm run test:agents:http` in another terminal. Set `AGENT_EXPECT_SIGNING=1` to require the signed checkout-preview success path. `AGENT_TEST_URL` selects a different test server. The suite checks real HTTP responses, exact skill hashes, referenced resources, REST validation, MCP client round trips, A2A messages, and disabled payment routes.

After deploying to the public domain, run the readiness scan above. Local tests cannot establish the live domain's scan results. Browser WebMCP detection depends on native browser support; unsupported browsers retain the standard storefront. If Cloudflare manages robots or rewrites response headers, preserve these origin declarations and the distinction between HTML and Markdown.
