import Image from "next/image";
import { useState } from "react";
import mornlarkLogo from "../mornlark.png";
import { formatPrice, productImagePath, productPath } from "./catalog-format";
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
  | "compare";

export function Icon({ name, size = 20 }: { name: SymbolName; size?: number }) {
  const paths = {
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
  disabled,
  onAdd,
}: {
  product: Product;
  disabled: boolean;
  onAdd: (product: Product) => void;
}) {
  const url = productPath(product.id);
  return (
    <article className="card">
      <a href={url} className="card-photo" aria-label={`View ${product.name}`}>
        <Photo product={product} />
        {product.availability === "out_of_stock" ? (
          <span className="sale sold-out">Out of stock</span>
        ) : (
          product.original_price_cents !== null &&
          product.original_price_cents > product.price_cents && (
            <span className="sale">Sale</span>
          )
        )}
      </a>
      <div className="card-info">
        <span className="eyebrow cat-label">{product.category}</span>
        <h3>
          <a href={url}>{product.name}</a>
        </h3>
        <p>{product.tagline}</p>
        <div className="card-bottom">
          <Price product={product} />
          <button
            className="add"
            disabled={disabled || product.availability === "out_of_stock"}
            aria-label={`Add ${product.name} to bag`}
            onClick={() => onAdd(product)}
          >
            <Icon name="plus" size={18} />
          </button>
        </div>
      </div>
    </article>
  );
}

export function ShopHero({ products }: { products: Product[] }) {
  const atlas = products.find((p) => p.art === "atlas");
  const featured = (
    atlas ? [atlas, ...products.filter((p) => p.id !== atlas.id)] : products
  ).slice(0, 4);
  const [index, setIndex] = useState(0);
  const model = featured[index] || featured[0];
  return (
    <section className="hero" aria-label="The robot shop">
      {model && (
        <div className="hero-art" key={model.id}>
          <Photo product={model} priority />
        </div>
      )}
      <div className="hero-copy">
        <p className="eyebrow hero-label">
          <span className="signal" aria-hidden="true" /> The robot shop
        </p>
        <h1>
          Robots for <br />
          <em>real life.</em>
        </h1>
        <p className="hero-intro">
          Meet the machines built to work, explore, and live alongside you.
        </p>
        <a className="primary" href="#collection">
          Shop the collection
        </a>
      </div>
      {model && (
        <div className="hero-controls">
          <div className="model-label" aria-live="polite">
            <span className="target" aria-hidden="true" />
            <div>
              <span className="eyebrow">Featured model</span>
              <a href={productPath(model.id)}>{model.name}</a>
            </div>
          </div>
          {featured.length > 1 && (
            <div
              className="model-switch"
              role="group"
              aria-label="Featured models"
            >
              {featured.map((p, i) => (
                <button
                  key={p.id}
                  aria-label={`Feature ${p.name}`}
                  aria-pressed={p.id === model.id}
                  onClick={() => setIndex(i)}
                >
                  <span />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export function ProductDetail({
  product,
  disabled,
  checkoutEnabled,
  shoppingPolicies,
  onAdd,
}: {
  product: Product;
  disabled: boolean;
  checkoutEnabled: boolean;
  shoppingPolicies?: { shipping?: string; returns?: string };
  onAdd: (product: Product) => void;
}) {
  return (
    <section className="detail" aria-labelledby="product-title">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <a href="/#collection">Robot collection</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{product.name}</span>
      </nav>
      <div className="detail-grid">
        <div className="detail-photo">
          <Photo product={product} priority />
        </div>
        <div className="detail-copy">
          <p className="eyebrow hero-label">
            <span className="signal" aria-hidden="true" />
            {product.category}
          </p>
          <h1 id="product-title">{product.name}</h1>
          <p className="detail-intro">{product.tagline}</p>
          <div className="detail-price">
            <Price product={product} />
            <span>USD</span>
          </div>
          {product.availability && (
            <p className="stock-status">
              {product.availability === "in_stock"
                ? "In stock"
                : "Out of stock"}
            </p>
          )}
          <button
            className="primary detail-add"
            disabled={disabled || product.availability === "out_of_stock"}
            onClick={() => onAdd(product)}
          >
            <Icon name="bag" size={17} />
            Add to bag
          </button>
          <p className="order-note">
            {checkoutEnabled
              ? "Checkout records an order request. No payment is collected here."
              : "You can save items to your bag. Order requests are currently unavailable."}
          </p>
          {shoppingPolicies?.shipping && (
            <div className="detail-block">
              <h2>Shipping</h2>
              <p>{shoppingPolicies.shipping}</p>
            </div>
          )}
          {shoppingPolicies?.returns && (
            <div className="detail-block">
              <h2>Returns</h2>
              <p>{shoppingPolicies.returns}</p>
            </div>
          )}
          <div className="detail-block">
            <h2>About this robot</h2>
            <p>{product.description}</p>
            <p className="sku">
              SKU <span>{product.id}</span>
            </p>
          </div>
          {product.features.length > 0 && (
            <div className="detail-block">
              <h2>Features</h2>
              <ul className="feature-list">
                {product.features.map((feature, i) => (
                  <li key={i}>{feature}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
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
              <ul className="feature-list">
                {product.features.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
              <a className="text-button" href={productPath(product.id)}>
                View product
              </a>
            </section>
          );
        })}
      </div>
    </>
  );
}
