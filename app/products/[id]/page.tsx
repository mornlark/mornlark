import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import {
  isPricedProduct,
  productImagePath,
  productPath,
} from "../../catalog-format";
import { getProducts, isCheckoutEnabled } from "../../products";
import { getSiteOrigin } from "../../site-url";
import { getShoppingPolicies } from "../../shopping-policies";
import { JsonLd, productSchema } from "../../structured-data";
import Store from "../../store";

export const dynamic = "force-dynamic";
type RouteProps = { params: Promise<{ id: string }> };

const getDetail = cache(async (id: string) => {
  const [products, origin] = await Promise.all([
    getProducts(),
    getSiteOrigin(),
  ]);
  const product = products.find((entry) => entry.id === id);
  if (!product) notFound();
  return { product, products, origin };
});

export async function generateMetadata({
  params,
}: RouteProps): Promise<Metadata> {
  const { product, origin } = await getDetail((await params).id);
  const path = productPath(product.id);
  const url = origin + path;
  const image = productImagePath(product.art);
  const title = isPricedProduct(product)
    ? product.name
    : `${product.name} — Concept preview`;
  return {
    title,
    description: product.description,
    alternates: {
      canonical: url,
      types: { "text/markdown": origin + "/markdown" + path },
    },
    openGraph: {
      title,
      description: product.description,
      url,
      siteName: "Mornlark Robotics",
      images: image ? [{ url: origin + image, alt: product.name }] : [],
    },
  };
}

export default async function ProductPage({ params }: RouteProps) {
  const { products, product, origin } = await getDetail((await params).id);
  return (
    <>
      <JsonLd data={productSchema(product, origin)} />
      <Store
        products={products}
        unavailable={false}
        selectedProduct={product}
        checkoutEnabled={isCheckoutEnabled()}
        shoppingPolicies={
          isPricedProduct(product) ? getShoppingPolicies() : undefined
        }
      />
    </>
  );
}
