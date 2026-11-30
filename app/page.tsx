const products = [
  { name: "Stoneware mug", category: "Kitchen", price: 18 },
  { name: "Linen tea towel", category: "Kitchen", price: 12.5 },
  { name: "Oak desk tray", category: "Office", price: 28 },
  { name: "Grid notebook", category: "Stationery", price: 8 },
  { name: "Canvas tote", category: "Accessories", price: 24 },
];

const priceFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export default function Home() {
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
            <tr key={product.name} className="border-b border-zinc-200 dark:border-zinc-800">
              <th scope="row" className="px-3 py-4 font-medium">{product.name}</th>
              <td className="px-3 py-4">{product.category}</td>
              <td className="px-3 py-4 text-right tabular-nums">{priceFormat.format(product.price)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
