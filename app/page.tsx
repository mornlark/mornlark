import type { Metadata } from "next";
import { cache } from "react";
import { getProducts, isCheckoutEnabled } from "./products";
import { getSiteOrigin } from "./site-url";
import { catalogSchema, JsonLd } from "./structured-data";
import Store from "./store";

export const dynamic = "force-dynamic";

const getCatalog = cache(() => getProducts().catch(() => null));

export async function generateMetadata(): Promise<Metadata> {
  const [origin, products] = await Promise.all([getSiteOrigin(), getCatalog()]);
  return {
    alternates: {
      canonical: origin + "/",
      types: { "text/markdown": origin + "/markdown" },
    },
    robots: products === null ? { index: false, follow: true } : undefined,
    openGraph: {
      type: "website",
      title: "Mornlark Robotics | Robot Shop",
      description: "Explore robots for work, home and companionship.",
      url: origin + "/",
      siteName: "Mornlark Robotics",
    },
  };
}

export default async function Home() {
  const [origin, products] = await Promise.all([getSiteOrigin(), getCatalog()]);
  return (
    <>
      {products && <JsonLd data={catalogSchema(products, origin)} />}
      <Store
        products={products ?? []}
        unavailable={products === null}
        checkoutEnabled={isCheckoutEnabled()}
      />
    </>
  );
}
