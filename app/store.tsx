"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { trackItems } from "./analytics";
import { formatPrice, isPricedProduct } from "./catalog-format";
import {
  Brand,
  Icon,
  ModelComparison,
  Photo,
  ProductCard,
} from "./shop-components";
import type { Product } from "./products";
import { ProductDetail } from "./product-detail";
import { ShopHero } from "./showroom-hero";

type Bag = Record<string, number>;
type Panel = "bag" | "checkout" | "receipt" | "compare" | null;

function loadBag(products: Product[]) {
  try {
    const stored = JSON.parse(localStorage.getItem("mornlark-bag") || "{}");
    return Object.fromEntries(
      products
        .filter(
          (p) =>
            isPricedProduct(p) &&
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
  selectedProduct,
  shoppingPolicies,
  checkoutEnabled = true,
}: {
  products: Product[];
  unavailable: boolean;
  selectedProduct?: Product;
  shoppingPolicies?: { shipping?: string; returns?: string };
  checkoutEnabled?: boolean;
}) {
  const [bag, setBag] = useState<Bag>({});
  const [loaded, setLoaded] = useState(false);
  const [category, setCategory] = useState("");
  const [showSpecs, setShowSpecs] = useState(false);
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
  const collectionUrl = selectedProduct ? "/#collection" : "#collection";
  const related = products
    .filter((p) => p.id !== selectedProduct?.id)
    .sort(
      (a, b) =>
        Number(b.category === selectedProduct?.category) -
        Number(a.category === selectedProduct?.category),
    )
    .slice(0, 3);
  const categories = [...new Set(products.map((p) => p.category))];
  const lines = products.filter(isPricedProduct).filter((p) => bag[p.id] > 0);
  const soldOutInBag = lines.some((p) => p.availability === "out_of_stock");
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

  useEffect(() => {
    if (
      !selectedProduct &&
      new URLSearchParams(window.location.search).get("search") === "1"
    ) {
      setSearchOpen(true);
    }
  }, [selectedProduct]);

  const shown = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = products.filter(
      (p) =>
        (!category || p.category === category) &&
        [p.name, p.category, p.tagline, p.description, ...p.features]
          .join(" ")
          .toLowerCase()
          .includes(query),
    );
    if (sort === "low" || sort === "high") {
      filtered.sort((a, b) => {
        if (!isPricedProduct(a)) return isPricedProduct(b) ? 1 : 0;
        if (!isPricedProduct(b)) return -1;
        return sort === "low"
          ? a.price_cents - b.price_cents
          : b.price_cents - a.price_cents;
      });
    }
    if (sort === "name") filtered.sort((a, b) => a.name.localeCompare(b.name));
    return filtered;
  }, [products, category, search, sort]);

  function openBag() {
    trackItems(
      "view_cart",
      lines.map((product) => ({ product, quantity: bag[product.id] })),
    );
    setPanel("bag");
  }
  function adjust(p: Product, change: number) {
    const current = bag[p.id] || 0;
    if (
      !isPricedProduct(p) ||
      (change > 0 && p.availability === "out_of_stock")
    )
      return false;
    if (current + change < 0 || current + change > 99) return false;
    trackItems(change > 0 ? "add_to_cart" : "remove_from_cart", [
      { product: p, quantity: Math.abs(change) },
    ]);
    setBag((prev) => ({
      ...prev,
      [p.id]: Math.max(0, Math.min(99, (prev[p.id] || 0) + change)),
    }));
    return true;
  }
  function add(p: Product) {
    if (adjust(p, 1)) setNotice(p.name + " added to bag");
  }
  function openSearch() {
    setSearchOpen(true);
    document.getElementById("collection")?.scrollIntoView();
    searchField.current?.focus();
  }
  async function checkout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || !checkoutEnabled || soldOutInBag || !count)
      return;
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
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <div className="wrap header-inner">
          <Brand />
          <nav className="main-nav" aria-label="Shop navigation">
            <a href={selectedProduct ? "/#showroom" : "#showroom"}>Showroom</a>
            <a href={collectionUrl}>Shop robots</a>
            {products.length > 1 && (
              <button onClick={() => setPanel("compare")}>
                Compare models
              </button>
            )}
          </nav>
          <div className="header-actions">
            {products.length > 1 && (
              <button
                className="mobile-compare icon-btn"
                aria-label="Compare models"
                onClick={() => setPanel("compare")}
              >
                <Icon name="compare" size={18} />
              </button>
            )}
            {selectedProduct ? (
              <a
                href="/?search=1#collection"
                className="search-btn icon-btn"
                aria-label="Search robots"
              >
                <Icon name="search" />
              </a>
            ) : (
              <button
                className="search-btn icon-btn"
                aria-label="Search robots"
                onClick={openSearch}
              >
                <Icon name="search" />
              </button>
            )}
            <button className="bag-btn" onClick={openBag}>
              <Icon name="bag" size={19} /> Bag{" "}
              <span className="bag-count">{count}</span>
            </button>
          </div>
        </div>
      </header>
      <main className={selectedProduct ? "wrap" : undefined} id="main">
        {selectedProduct ? (
          <>
            <ProductDetail
              product={selectedProduct}
              disabled={!loaded || bag[selectedProduct.id] >= 99}
              checkoutEnabled={checkoutEnabled}
              shoppingPolicies={shoppingPolicies}
              onAdd={add}
            />
            {related.length > 0 && (
              <section
                className="collection related"
                aria-labelledby="related-title"
              >
                <div className="collection-head">
                  <h2 id="related-title">Explore more robots</h2>
                  <a href={collectionUrl} className="text-button">
                    View all robots
                  </a>
                </div>
                <div className="grid">
                  {related.map((p) => (
                    <ProductCard
                      key={p.id}
                      product={p}
                      disabled={!loaded || bag[p.id] >= 99}
                      onAdd={add}
                    />
                  ))}
                </div>
              </section>
            )}
          </>
        ) : (
          <>
            <ShopHero products={products} />
            <section
              id="collection"
              className="wrap collection"
              aria-labelledby="collection-title"
            >
              <div className="collection-head">
                <h2 id="collection-title">Robot lineup</h2>
                <div
                  className="catalog-layout"
                  role="group"
                  aria-label="Catalog view"
                >
                  <button
                    aria-pressed={!showSpecs}
                    onClick={() => setShowSpecs(false)}
                  >
                    <Icon name="grid" size={15} />
                    Gallery
                  </button>
                  <button
                    aria-pressed={showSpecs}
                    onClick={() => setShowSpecs(true)}
                  >
                    <Icon name="list" size={16} />
                    Specs
                  </button>
                </div>
              </div>
              <div className="toolbar">
                <div
                  className="filters"
                  role="group"
                  aria-label="Product category"
                >
                  {["", ...categories].map((c) => (
                    <button
                      key={c}
                      onClick={() => setCategory(c)}
                      aria-pressed={category === c}
                      className={category === c ? "active" : undefined}
                    >
                      {c || "All robots"}
                    </button>
                  ))}
                </div>
                <label className="sort mobile-category">
                  <select
                    aria-label="Filter by category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {["", ...categories].map((c) => (
                      <option key={c} value={c}>
                        {c || "All robots"}
                      </option>
                    ))}
                  </select>
                  <Icon name="chevron" size={15} />
                </label>
                <span className="product-count" aria-live="polite">
                  {shown.length} {shown.length === 1 ? "model" : "models"}
                </span>
                <label className="sort">
                  <select
                    aria-label="Sort products"
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                  >
                    <option value="featured">Featured</option>
                    <option value="low">Price, low to high</option>
                    <option value="high">Price, high to low</option>
                    <option value="name">Name, A–Z</option>
                  </select>
                  <Icon name="chevron" size={15} />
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
              <div className={showSpecs ? "grid spec-grid" : "grid"}>
                {shown.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    showSpecs={showSpecs}
                    disabled={!loaded || bag[p.id] >= 99}
                    onAdd={add}
                  />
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
          </>
        )}
      </main>
      <footer>
        <div className="wrap foot">
          <Brand />
          <nav aria-label="Footer navigation">
            <a href={collectionUrl}>Shop robots</a>
            {products.length > 1 && (
              <button onClick={() => setPanel("compare")}>
                Compare models
              </button>
            )}
          </nav>
          <a href="/markdown" className="catalog-md">
            Markdown catalog
          </a>
        </div>
      </footer>
      <div className={"toast" + (notice ? " visible" : "")} role="status">
        {notice && (
          <>
            <Icon name="check" size={16} />
            {notice}
            <button
              onClick={() => {
                openBag();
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
        className={
          panel === "compare"
            ? "shop-dialog compare-dialog"
            : "shop-dialog bag-drawer"
        }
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
          {panel === "compare" && products.length > 1 && (
            <ModelComparison products={products} selected={selectedProduct} />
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
                    href={collectionUrl}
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
                          {p.availability === "out_of_stock" && (
                            <small>Out of stock</small>
                          )}
                          {panel === "bag" ? (
                            <>
                              <div className="stepper">
                                <button
                                  aria-label={
                                    "Decrease " + p.name + " quantity"
                                  }
                                  onClick={() => adjust(p, -1)}
                                >
                                  <Icon name="minus" size={13} />
                                </button>
                                {bag[p.id]}
                                <button
                                  disabled={
                                    bag[p.id] >= 99 ||
                                    p.availability === "out_of_stock"
                                  }
                                  aria-label={
                                    "Increase " + p.name + " quantity"
                                  }
                                  onClick={() => adjust(p, 1)}
                                >
                                  <Icon name="plus" size={13} />
                                </button>
                              </div>
                              <button
                                className="remove-line"
                                aria-label={`Remove ${p.name} from bag`}
                                onClick={() => adjust(p, -bag[p.id])}
                              >
                                Remove
                              </button>
                            </>
                          ) : (
                            <small>Quantity {bag[p.id]}</small>
                          )}
                        </div>
                        <b>{formatPrice(p.price_cents * bag[p.id])}</b>
                      </li>
                    ))}
                  </ul>
                  <div className="total">
                    <strong>Item total</strong>
                    <strong>{formatPrice(total)}</strong>
                  </div>
                  {panel === "bag" ? (
                    <>
                      {soldOutInBag && (
                        <p className="order-note">
                          Remove out-of-stock items to continue to checkout.
                        </p>
                      )}
                      {!checkoutEnabled && (
                        <p className="order-note">
                          Your items are saved in this browser. Order requests
                          are currently unavailable.
                        </p>
                      )}
                      <button
                        className="primary full"
                        disabled={!checkoutEnabled || soldOutInBag}
                        onClick={() => {
                          trackItems(
                            "begin_checkout",
                            lines.map((product) => ({
                              product,
                              quantity: bag[product.id],
                            })),
                          );
                          setPanel("checkout");
                          setError("");
                        }}
                      >
                        Continue to checkout
                      </button>
                    </>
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
                  <strong>{formatPrice(receipt.total)}</strong>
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
