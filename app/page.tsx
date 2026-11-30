import { getProducts } from "./products";

export const dynamic = "force-dynamic";

const priceFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export default async function Home() {
  const products = await getProducts();
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-8 sm:py-20">
      <h1 id="products-heading" className="mb-6 text-3xl font-semibold tracking-tight">
        Products
      </h1>
      <table aria-labelledby="products-heading" className="w-full border-collapse text-left text-sm">
        <thead className="bg-zinc-100 dark:bg-zinc-900">
          <tr>
            <th scope="col" className="px-3 py-3">Product</th>
            <th scope="col" className="px-3 py-3">Category</th>
            <th scope="col" className="px-3 py-3 text-right">Price (USD)</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.id} className="border-b border-zinc-200 dark:border-zinc-800">
              <th scope="row" className="px-3 py-4 font-normal">
                <details>
                  <summary className="cursor-pointer font-medium">{product.name}</summary>
                  <p className="mt-2">{product.description}</p>
                  <ul className="mt-2 list-disc pl-5">
                    {product.features.map((feature, index) => <li key={index}>{feature}</li>)}
                  </ul>
                </details>
                <p className="mt-1 text-zinc-600 dark:text-zinc-400">{product.tagline}</p>
              </th>
              <td className="px-3 py-4">{product.category}</td>
              <td className="px-3 py-4 text-right tabular-nums">
                {priceFormat.format(product.price_cents / 100)}
                {product.original_price_cents !== null && (
                  <del className="block text-zinc-600 dark:text-zinc-400">
                    <span className="sr-only">Original price </span>
                    {priceFormat.format(product.original_price_cents / 100)}
                  </del>
                )}
              </td>
            </tr>
          ))}
          {products.length === 0 && (
            <tr><td colSpan={3} className="px-3 py-4">No products available.</td></tr>
          )}
        </tbody>
      </table>
    </main>
  );
}
