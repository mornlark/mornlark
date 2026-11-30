import type { Metadata } from "next";
import { io } from "next/cache";
import { listProducts } from "@/lib/products";
import { CatalogUnavailableError, type Product } from "./catalog";
import Storefront from "./storefront";

export const metadata: Metadata = {
  alternates: { canonical: "https://mornlark.com/" },
};

// Wait for current products so the catalog is visible before JavaScript runs.
export const instant = false;

export default async function Home() {
  await io();
  let products: Product[];
  try {
    products = await listProducts();
  } catch (error) {
    if (!(error instanceof CatalogUnavailableError)) throw error;
    return (
      <main className="container catalog-status">
        <h1>The robot collection is temporarily unavailable.</h1>
        <form action="/" method="get">
          <button className="button button-dark" type="submit">
            Try again
          </button>
        </form>
      </main>
    );
  }
  return <Storefront products={products} />;
}
