import type { Product } from "./products";
import { productImagePath, productPath } from "./catalog-format";

export function productSchema(product: Product, origin: string) {
  const url = origin + productPath(product.id);
  const image = productImagePath(product.art);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": url + "#product",
    url,
    name: product.name,
    sku: product.id,
    description: product.description,
    category: product.category,
    image: image ? origin + image : undefined,
    offers: {
      "@type": "Offer",
      url,
      price: (product.price_cents / 100).toFixed(2),
      priceCurrency: "USD",
      availability:
        product.availability === "in_stock"
          ? "https://schema.org/InStock"
          : product.availability === "out_of_stock"
            ? "https://schema.org/OutOfStock"
            : undefined,
      seller: {
        "@type": "Organization",
        name: "Mornlark Robotics",
        url: origin,
      },
    },
  };
}

export function catalogSchema(products: Product[], origin: string) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    url: origin + "/",
    name: "Mornlark Robotics shop",
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: products.length,
      itemListElement: products.map((product, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: product.name,
        url: origin + productPath(product.id),
      })),
    },
  };
}

export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
