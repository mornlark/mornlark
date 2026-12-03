import type { Product } from "./products";
import {
  isPricedProduct,
  productImagePath,
  productPath,
} from "./catalog-format";

export function productSchema(product: Product, origin: string) {
  const url = origin + productPath(product.id);
  const image = productImagePath(product.art);
  const priced = isPricedProduct(product);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": url + "#product",
    url,
    name: product.name,
    sku: priced ? product.id : undefined,
    description: product.description,
    category: product.category,
    image: image ? origin + image : undefined,
    additionalProperty: priced
      ? undefined
      : {
          "@type": "PropertyValue",
          name: "Model status",
          value: "Concept preview",
        },
    offers: priced
      ? {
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
        }
      : undefined,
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
        description: isPricedProduct(product) ? undefined : "Concept preview",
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
