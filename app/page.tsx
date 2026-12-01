import { getProducts } from "./products";
import Store from "./store";

export const dynamic = "force-dynamic";

export default async function Home() {
  const products = await getProducts().catch(() => null);
  return <Store products={products ?? []} unavailable={products === null} />;
}
