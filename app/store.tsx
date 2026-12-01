"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import mornlarkLogo from "../mornlark.png";
import type { Product } from "./products";

type Bag = Record<string, number>;
type Panel = "bag" | "checkout" | "receipt" | Product | null;
type SymbolName =
  | "bag"
  | "plus"
  | "minus"
  | "close"
  | "search"
  | "chevron"
  | "sliders"
  | "check"
  | "cube";

function Icon({ name, size = 20 }: { name: SymbolName; size?: number }) {
  const paths: Record<SymbolName, React.ReactNode> = {
    bag: (
      <>
        <path d="M4.5 7.5h15l1 13h-17z" />
        <path d="M8.5 9V6a3.5 3.5 0 0 1 7 0v3" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    minus: <path d="M5 12h14" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    search: (
      <>
        <circle cx="10" cy="10" r="6.5" />
        <path d="m15 15 5 5" />
      </>
    ),
    chevron: <path d="m7 10 5 5 5-5" />,
    sliders: <path d="M3 7h10m4 0h4M3 17h4m4 0h10M13 4v6M8 14v6" />,
    check: <path d="m4 12 5 5 11-11" />,
    cube: (
      <>
        <path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10" />
      </>
    ),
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

const art = new Set(["atlas", "scout", "cleanbot", "miko"]);
const usd = (cents: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents % 100 ? 2 : 0,
  }).format(cents / 100);

function Photo({ product }: { product: Product }) {
  return art.has(product.art) ? (
    <img src={"/robots/" + product.art + ".webp"} alt={product.name} />
  ) : (
    <span className="placeholder">
      <Icon name="cube" size={64} />
    </span>
  );
}

function Price({ product }: { product: Product }) {
  return (
    <span className="price">
      {usd(product.price_cents)}{" "}
      {product.original_price_cents > product.price_cents && (
        <del>{usd(product.original_price_cents)}</del>
      )}
    </span>
  );
}

function Brand() {
  return (
    <a className="brand" href="#top" aria-label="Mornlark Robotics home">
      <Image src={mornlarkLogo} width={38} height={38} alt="" />
      <span>
        Mornlark<span className="brand-sub">ROBOTICS</span>
      </span>
    </a>
  );
}

function loadBag(products: Product[]) {
  try {
    const stored = JSON.parse(localStorage.getItem("mornlark-bag") || "{}");
    return Object.fromEntries(
      products
        .filter(
          (p) =>
            Object.hasOwn(stored, p.id) &&
            Number.isInteger(stored[p.id]) &&
            stored[p.id] > 0,
        )
        .map((p) => [p.id, Math.min(99, stored[p.id])]),
    );
  } catch {
    return {};
  }
}

export default function Store({
  products,
  unavailable,
}: {
  products: Product[];
  unavailable: boolean;
}) {
  const [bag, setBag] = useState<Bag>({});
  const [loaded, setLoaded] = useState(false);
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("featured");
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [panel, setPanel] = useState<Panel>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState({ id: "", total: 0 });
  const [notice, setNotice] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const searchField = useRef<HTMLInputElement>(null);
  const lastAttempt = useRef({ payload: "", key: "" });
  const submitting = useRef(false);
  const featured = products.find((p) => p.art === "atlas") || products[0];
  const categories = [...new Set(products.map((p) => p.category))];
  const lines = products.filter((p) => bag[p.id] > 0);
  const count = lines.reduce((n, p) => n + bag[p.id], 0);
  const total = lines.reduce((n, p) => n + bag[p.id] * p.price_cents, 0);

  useEffect(() => {
    if (!unavailable) {
      setBag(loadBag(products));
      setLoaded(true);
    }
  }, [products, unavailable]);
  useEffect(() => {
    if (loaded) {
      try {
        localStorage.setItem("mornlark-bag", JSON.stringify(bag));
      } catch {}
    }
  }, [bag, loaded]);
  useEffect(() => {
    if (panel !== null) {
      dialog.current?.showModal();
      document.body.classList.add("locked");
    } else {
      dialog.current?.close();
      document.body.classList.remove("locked");
    }
    return () => document.body.classList.remove("locked");
  }, [panel]);
  useEffect(() => {
    if (searchOpen) searchField.current?.focus();
  }, [searchOpen]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 2400);
    return () => clearTimeout(timer);
  }, [notice]);

  const shown = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = products.filter(
      (p) =>
        (!category || p.category === category) &&
        [p.name, p.category, p.tagline, ...p.features]
          .join(" ")
          .toLowerCase()
          .includes(query),
    );
    if (sort === "low") filtered.sort((a, b) => a.price_cents - b.price_cents);
    if (sort === "high") filtered.sort((a, b) => b.price_cents - a.price_cents);
    if (sort === "name") filtered.sort((a, b) => a.name.localeCompare(b.name));
    return filtered;
  }, [products, category, search, sort]);

  function adjust(p: Product, change: number) {
    setBag((prev) => ({
      ...prev,
      [p.id]: Math.max(0, Math.min(99, (prev[p.id] || 0) + change)),
    }));
  }
  function add(p: Product) {
    adjust(p, 1);
    setNotice(p.name + " added to bag");
  }
  function openSearch() {
    setSearchOpen(true);
    document.getElementById("collection")?.scrollIntoView();
    searchField.current?.focus();
  }
  async function checkout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      const form = new FormData(event.currentTarget);
      const order = {
        name: form.get("name"),
        email: form.get("email"),
        items: lines.map((p) => ({
          id: p.id,
          quantity: bag[p.id],
          price: p.price_cents,
        })),
      };
      const payload = JSON.stringify(order);
      if (lastAttempt.current.payload !== payload)
        lastAttempt.current = { payload, key: crypto.randomUUID() };
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...order, requestKey: lastAttempt.current.key }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || "Please try again.");
        return;
      }
      lastAttempt.current = { payload: "", key: "" };
      setReceipt(result);
      setBag({});
      setPanel("receipt");
    } catch {
      setError("We couldn’t confirm your order. Please try again.");
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <div id="top">
      <header className="header">
        <div className="wrap header-inner">
          <Brand />
          <nav aria-label="Shop navigation">
            <a href="#collection" className="nav-shop">
              Shop robots
            </a>
            <button
              className="icon-btn search-btn"
              aria-label="Search robots"
              onClick={openSearch}
            >
              <Icon name="search" />
            </button>
            <button className="bag-btn" onClick={() => setPanel("bag")}>
              <Icon name="bag" size={18} /> Bag <span>{count}</span>
            </button>
          </nav>
        </div>
      </header>
      <main className="wrap">
        <section className="hero" aria-label="Robot shop">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="bars" aria-hidden="true">
                ▰▰▰
              </span>{" "}
              THE ROBOT SHOP
            </div>
            <h1>
              Robots for <br />
              real life<span>.</span>
            </h1>
            <p>
              Meet the machines built to work, explore, and live alongside you.
            </p>
            <a className="primary" href="#collection">
              Shop the collection
            </a>
          </div>
          <div className="hero-visual">
            {featured && (
              <>
                <Photo product={featured} />
                <button
                  className="hero-caption"
                  onClick={() => setPanel(featured)}
                >
                  <i aria-hidden="true" />
                  <span>
                    <small>IN FOCUS</small>
                    <strong>{featured.name}</strong>
                  </span>
                  <Icon name="plus" size={16} />
                </button>
              </>
            )}
            <span className="reticle r-top" aria-hidden="true" />
            <span className="reticle r-bottom" aria-hidden="true" />
          </div>
        </section>
        <section
          id="collection"
          className="collection"
          aria-labelledby="collection-title"
        >
          <div className="collection-head">
            <h2 id="collection-title">
              The collection<span className="title-dot">.</span>
            </h2>
            <span className="product-count">
              {shown.length} {shown.length === 1 ? "robot" : "robots"}
            </span>
          </div>
          <div className="toolbar">
            <div className="filters" aria-label="Product category">
              {["", ...categories].map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  aria-pressed={category === c}
                  className={category === c ? "active" : ""}
                >
                  {c || "All robots"}
                </button>
              ))}
            </div>
            <label className="sort">
              <Icon name="sliders" size={15} />
              <select
                aria-label="Sort products"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="featured">Featured</option>
                <option value="low">Price: low to high</option>
                <option value="high">Price: high to low</option>
                <option value="name">Name: A–Z</option>
              </select>
              <Icon name="chevron" size={14} />
            </label>
          </div>
          {searchOpen && (
            <div className="search-row">
              <Icon name="search" />
              <input
                ref={searchField}
                aria-label="Search the collection"
                value={search}
                placeholder="Search robots or features"
                onChange={(e) => setSearch(e.target.value)}
              />
              <button
                className="icon-btn"
                aria-label="Close search"
                onClick={() => {
                  setSearch("");
                  setSearchOpen(false);
                }}
              >
                <Icon name="close" />
              </button>
            </div>
          )}
          <div className="grid">
            {shown.map((p) => (
              <article className="card" key={p.id}>
                <button
                  className="card-photo"
                  onClick={() => setPanel(p)}
                  aria-label={"View " + p.name}
                >
                  <Photo product={p} />
                  {p.original_price_cents > p.price_cents && (
                    <span className="sale">Sale</span>
                  )}
                </button>
                <div className="card-info">
                  <span className="cat-label">{p.category}</span>
                  <h3>
                    <button onClick={() => setPanel(p)}>{p.name}</button>
                  </h3>
                  <p>{p.tagline}</p>
                  <div className="card-bottom">
                    <Price product={p} />
                    <button
                      className="add"
                      disabled={!loaded || bag[p.id] >= 99}
                      aria-label={"Add " + p.name + " to bag"}
                      onClick={() => add(p)}
                    >
                      <Icon name="plus" size={17} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          {!shown.length && (
            <div className="empty">
              <h3>
                {unavailable
                  ? "The catalog is temporarily unavailable."
                  : products.length
                    ? "No matching robots"
                    : "The collection is empty."}
              </h3>
              {unavailable ? (
                <button onClick={() => location.reload()}>Try again</button>
              ) : (
                products.length > 0 && (
                  <button
                    onClick={() => {
                      setCategory("");
                      setSearch("");
                    }}
                  >
                    Clear filters
                  </button>
                )
              )}
            </div>
          )}
        </section>
      </main>
      <footer>
        <div className="wrap foot">
          <Brand />
          <span>Robot shop</span>
          <a href="#top">Back to top</a>
        </div>
      </footer>
      <div className={"toast" + (notice ? " visible" : "")} role="status">
        {notice && (
          <>
            <Icon name="check" size={16} />
            {notice}
            <button
              onClick={() => {
                setPanel("bag");
                setNotice("");
              }}
            >
              View bag
            </button>
          </>
        )}
      </div>
      <dialog
        ref={dialog}
        aria-labelledby="panel-title"
        onCancel={(event) => {
          if (busy) event.preventDefault();
          else setPanel(null);
        }}
        onClick={(e) => {
          if (e.target === dialog.current && !busy) setPanel(null);
        }}
      >
        <div className="dialog-body">
          <button
            className="dismiss icon-btn"
            aria-label="Close dialog"
            disabled={busy}
            onClick={() => setPanel(null)}
          >
            <Icon name="close" />
          </button>
          {typeof panel === "object" && panel && (
            <>
              <div className="detail-photo">
                <Photo product={panel} />
              </div>
              <span className="cat-label">{panel.category}</span>
              <h2 id="panel-title">{panel.name}</h2>
              <p>{panel.description}</p>
              <ul className="features">
                {panel.features.map((feature, i) => (
                  <li key={i}>{feature}</li>
                ))}
              </ul>
              <div className="detail-actions">
                <Price product={panel} />
                <button
                  className="primary"
                  disabled={!loaded || bag[panel.id] >= 99}
                  onClick={() => {
                    add(panel);
                    setPanel("bag");
                    setNotice("");
                  }}
                >
                  Add to bag <Icon name="bag" size={17} />
                </button>
              </div>
            </>
          )}
          {(panel === "bag" || panel === "checkout") && (
            <>
              <h2 id="panel-title">
                {panel === "bag" ? "Your bag" : "Checkout"}
              </h2>
              {!count ? (
                <>
                  <p>Your bag is empty.</p>
                  <a
                    className="primary"
                    href="#collection"
                    onClick={() => setPanel(null)}
                  >
                    Explore robots
                  </a>
                </>
              ) : (
                <>
                  <ul className="bag-lines">
                    {lines.map((p) => (
                      <li key={p.id}>
                        <div className="thumb">
                          <Photo product={p} />
                        </div>
                        <div>
                          <strong>{p.name}</strong>
                          {panel === "bag" ? (
                            <div className="stepper">
                              <button
                                aria-label={"Decrease " + p.name + " quantity"}
                                onClick={() => adjust(p, -1)}
                              >
                                <Icon name="minus" size={13} />
                              </button>
                              {bag[p.id]}
                              <button
                                disabled={bag[p.id] >= 99}
                                aria-label={"Increase " + p.name + " quantity"}
                                onClick={() => adjust(p, 1)}
                              >
                                <Icon name="plus" size={13} />
                              </button>
                            </div>
                          ) : (
                            <small>Quantity {bag[p.id]}</small>
                          )}
                        </div>
                        <b>{usd(p.price_cents * bag[p.id])}</b>
                      </li>
                    ))}
                  </ul>
                  <div className="total">
                    <strong>Item total</strong>
                    <strong>{usd(total)}</strong>
                  </div>
                  {panel === "bag" ? (
                    <button
                      className="primary full"
                      onClick={() => {
                        setPanel("checkout");
                        setError("");
                      }}
                    >
                      Continue to checkout
                    </button>
                  ) : (
                    <form onSubmit={checkout}>
                      <p>
                        Submit an order request. No payment is collected here.
                      </p>
                      <label>
                        Full name
                        <input
                          required
                          name="name"
                          maxLength={120}
                          autoComplete="name"
                          disabled={busy}
                        />
                      </label>
                      <label>
                        Email address
                        <input
                          required
                          type="email"
                          name="email"
                          maxLength={254}
                          autoComplete="email"
                          disabled={busy}
                        />
                      </label>
                      {error && (
                        <p role="alert" className="error">
                          {error}
                        </p>
                      )}
                      <button className="primary full" disabled={busy}>
                        {busy ? "Submitting…" : "Submit order request"}
                      </button>
                      <button
                        className="text-button"
                        type="button"
                        disabled={busy}
                        onClick={() => setPanel("bag")}
                      >
                        Edit bag
                      </button>
                    </form>
                  )}
                </>
              )}
            </>
          )}
          {panel === "receipt" && (
            <>
              <span className="success-icon">
                <Icon name="check" size={28} />
              </span>
              <h2 id="panel-title">Request received.</h2>
              <p>
                Your order request has been saved. Keep your reference for your
                records.
              </p>
              <div className="receipt">
                <small>Order reference</small>
                <code>{receipt.id}</code>
                <div className="total">
                  <strong>Item total</strong>
                  <strong>{usd(receipt.total)}</strong>
                </div>
              </div>
              <button className="primary full" onClick={() => setPanel(null)}>
                Continue shopping
              </button>
            </>
          )}
        </div>
      </dialog>
    </div>
  );
}
