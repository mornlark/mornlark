import Image from "next/image";
import { useState } from "react";
import mornlarkLogo from "../mornlark.png";
import {
  formatPrice,
  isPricedProduct,
  productImagePath,
  productPath,
} from "./catalog-format";
import type { Product } from "./products";

type SymbolName =
  | "bag"
  | "plus"
  | "minus"
  | "close"
  | "search"
  | "chevron"
  | "check"
  | "cube"
  | "compare"
  | "grid"
  | "list";

export function Icon({ name, size = 20 }: { name: SymbolName; size?: number }) {
  const paths = {
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" />
        <rect x="14" y="3" width="7" height="7" />
        <rect x="3" y="14" width="7" height="7" />
        <rect x="14" y="14" width="7" height="7" />
      </>
    ),
    list: <path d="M3 5h3m4 0h11M3 12h3m4 0h11M3 19h3m4 0h11" />,
    bag: (
      <>
        <path d="M4.5 7.5h15l1 13h-17z" />
        <path d="M8.5 9V6a3.5 3.5 0 0 1 7 0v3" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    compare: (
      <>
        <rect x="3" y="4" width="7" height="16" rx="1.5" />
        <rect x="14" y="4" width="7" height="16" rx="1.5" />
      </>
    ),
    minus: <path d="M5 12h14" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    search: (
      <>
        <circle cx="10" cy="10" r="6.5" />
        <path d="m15 15 5 5" />
      </>
    ),
    chevron: <path d="m7 10 5 5 5-5" />,
    check: <path d="m4 12 5 5 11-11" />,
    cube: <path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10" />,
  };
  return (
    <svg
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

export function Brand() {
  return (
    <a className="brand" href="/" aria-label="Mornlark Robotics home">
      <Image src={mornlarkLogo} width={42} height={42} alt="" />
      <span>
        Mornlark<span className="brand-sub">Robotics</span>
      </span>
    </a>
  );
}

export function Photo({
  product,
  priority = false,
}: {
  product: Product;
  priority?: boolean;
}) {
  const src = productImagePath(product.art);
  return src ? (
    <img
      src={src}
      alt={product.name}
      width={950}
      height={950}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
    />
  ) : (
    <span className="placeholder" aria-label="Product image unavailable">
      <Icon name="cube" size={48} />
    </span>
  );
}

export function Price({ product }: { product: Product }) {
  if (!isPricedProduct(product)) {
    return <span className="concept-label">Concept preview</span>;
  }
  return (
    <span className="price">
      {formatPrice(product.price_cents)}
      {product.original_price_cents !== null &&
        product.original_price_cents > product.price_cents && (
          <del
            aria-label={`Original price ${formatPrice(product.original_price_cents)}`}
          >
            {formatPrice(product.original_price_cents)}
          </del>
        )}
    </span>
  );
}

export function ProductCard({
  product,
  showSpecs = false,
  disabled,
  onAdd,
}: {
  product: Product;
  disabled: boolean;
  showSpecs?: boolean;
  onAdd: (product: Product) => void;
}) {
  const url = productPath(product.id);
  const priced = isPricedProduct(product);
  return (
    <article className="card">
      <a href={url} className="card-photo" aria-label={`View ${product.name}`}>
        <Photo product={product} />
        {priced &&
          (product.availability === "out_of_stock" ? (
            <span className="sale sold-out">Out of stock</span>
          ) : (
            product.original_price_cents !== null &&
            product.original_price_cents > product.price_cents && (
              <span className="sale">Sale</span>
            )
          ))}
      </a>
      <div className="card-info">
        <span className="eyebrow cat-label">{product.category}</span>
        <h3>
          <a href={url}>{product.name}</a>
        </h3>
        <p>{product.tagline}</p>
        {showSpecs && product.features.length > 0 && (
          <ul
            className="card-specs"
            aria-label={`${product.name} ${priced ? "features" : "design details"}`}
          >
            {product.features.map((feature, index) => (
              <li key={index}>{feature}</li>
            ))}
          </ul>
        )}
        <div className="card-bottom">
          <Price product={product} />
          {priced ? (
            <button
              className="add"
              disabled={disabled || product.availability === "out_of_stock"}
              aria-label={`Add ${product.name} to bag`}
              onClick={() => onAdd(product)}
            >
              <Icon name="plus" size={15} />
              <span>Add</span>
            </button>
          ) : (
            <a
              className="concept-link"
              href={url}
              aria-label={`Explore ${product.name} concept`}
            >
              Explore design
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export function ModelComparison({
  products,
  selected,
}: {
  products: Product[];
  selected?: Product;
}) {
  const first = selected || products[0];
  const [ids, setIds] = useState([
    first.id,
    products.find((p) => p.id !== first.id)!.id,
  ]);
  return (
    <>
      <h2 id="panel-title">Compare robots</h2>
      <div className="comparison">
        {ids.map((id, index) => {
          const product = products.find((p) => p.id === id)!;
          return (
            <section key={index} aria-label={`Model ${index + 1}`}>
              <label className="model-select">
                <select
                  aria-label={`Choose model ${index + 1}`}
                  value={product.id}
                  onChange={(e) =>
                    setIds(
                      ids.map((v, i) => (i === index ? e.target.value : v)),
                    )
                  }
                >
                  {products.map((p) => (
                    <option
                      key={p.id}
                      value={p.id}
                      disabled={p.id === ids[1 - index]}
                    >
                      {p.name}
                      {isPricedProduct(p) ? "" : " (concept)"}
                    </option>
                  ))}
                </select>
                <Icon name="chevron" size={15} />
              </label>
              <div className="compare-photo">
                <Photo product={product} />
              </div>
              <h3>
                <a href={productPath(product.id)}>{product.name}</a>
              </h3>
              <Price product={product} />
              <p className="compare-use">{product.tagline}</p>
              <ul
                className="feature-list"
                aria-label={
                  isPricedProduct(product) ? "Features" : "Design details"
                }
              >
                {product.features.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
              <a className="text-button" href={productPath(product.id)}>
                {isPricedProduct(product) ? "View product" : "Explore design"}
              </a>
            </section>
          );
        })}
      </div>
    </>
  );
}
