import { listProducts } from "@/lib/products";
import { createCatalog } from "./catalog";

export const { searchProducts, getProduct, createQuote } = createCatalog(listProducts);
