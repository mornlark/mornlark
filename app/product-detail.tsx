import { useRef, useState } from "react";
import type { CSSProperties } from "react";
import { isPricedProduct, productImagePath } from "./catalog-format";
import type { Product } from "./products";
import { Icon, Price } from "./shop-components";
import "./product-detail.css";

type InspectionView = {
  label: string;
  scale: number;
  origin: string;
};

const fullView: InspectionView = {
  label: "Full view",
  scale: 1,
  origin: "50% 50%",
};
const detailViews: Record<string, InspectionView[]> = {
  atlas: [
    { label: "Faceplate", scale: 2, origin: "64% 27%" },
    { label: "Neck joint", scale: 2.4, origin: "51% 78%" },
  ],
  scout: [
    { label: "Head", scale: 2.6, origin: "84% 17%" },
    { label: "Leg joint", scale: 2.4, origin: "30% 56%" },
  ],
  cleanbot: [
    { label: "Top plate", scale: 2.3, origin: "50% 37%" },
    { label: "Front edge", scale: 2.6, origin: "55% 67%" },
  ],
  miko: [
    { label: "Display", scale: 2.5, origin: "58% 42%" },
    { label: "Arm joint", scale: 2.7, origin: "28% 62%" },
  ],
  "drift-mini": [
    { label: "Front sensor", scale: 3, origin: "50% 67%" },
    { label: "Side brush", scale: 3, origin: "0% 80%" },
  ],
  "pane-s1": [
    { label: "Carry handle", scale: 2.4, origin: "42% 29%" },
    { label: "Tether", scale: 2.6, origin: "100% 83%" },
  ],
  "pivot-arm": [
    { label: "Gripper", scale: 2.6, origin: "89% 45%" },
    { label: "Base joint", scale: 2.5, origin: "31% 69%" },
  ],
  "relay-cart": [
    { label: "Upper tray", scale: 2.2, origin: "50% 0%" },
    { label: "Drive wheel", scale: 2.7, origin: "6% 95%" },
  ],
};

function viewStyle(view: InspectionView) {
  return {
    "--pdp-scale": view.scale,
    "--pdp-origin": view.origin,
  } as CSSProperties;
}

// Sobel edge detection derives the overlay from the actual catalog photograph.
function drawContours(photo: HTMLImageElement, canvas: HTMLCanvasElement) {
  const width = Math.min(850, photo.naturalWidth);
  const height = Math.round((width * photo.naturalHeight) / photo.naturalWidth);
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.drawImage(photo, 0, 0, width, height);
  const frame = ctx.getImageData(0, 0, width, height);
  const gray = new Uint8Array(width * height);
  for (let i = 0; i < gray.length; i++) {
    const offset = i * 4;
    gray[i] =
      0.2126 * frame.data[offset] +
      0.7152 * frame.data[offset + 1] +
      0.0722 * frame.data[offset + 2];
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const center = y * width + x;
      let edge = 0;
      if (x > 0 && x < width - 1 && y > 0 && y < height - 1) {
        const up = center - width;
        const down = center + width;
        const gx =
          gray[up + 1] +
          2 * gray[center + 1] +
          gray[down + 1] -
          gray[up - 1] -
          2 * gray[center - 1] -
          gray[down - 1];
        const gy =
          gray[down - 1] +
          2 * gray[down] +
          gray[down + 1] -
          gray[up - 1] -
          2 * gray[up] -
          gray[up + 1];
        edge = Math.sqrt(
          Math.min(1, Math.max(0, (Math.abs(gx) + Math.abs(gy) - 10) / 235)),
        );
      }
      const offset = center * 4;
      frame.data[offset] = 16 + 239 * edge;
      frame.data[offset + 1] = 21 + 185 * edge;
      frame.data[offset + 2] = 23 + 94 * edge;
    }
  }
  ctx.putImageData(frame, 0, 0);
}

function ProductViewer({ product }: { product: Product }) {
  const [index, setIndex] = useState(0);
  const photo = useRef<HTMLImageElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<"photo" | "contours">("photo");
  const [contourState, setContourState] = useState<
    "idle" | "loading" | "ready" | "unavailable"
  >("idle");
  const showContours = mode === "contours" && contourState === "ready";
  const src = productImagePath(product.art);
  const views = [fullView, ...(src ? detailViews[product.art] || [] : [])];
  const activeView = views[index] || fullView;

  async function inspectContours() {
    setMode("contours");
    if (contourState !== "idle" || !photo.current || !canvas.current) return;
    setContourState("loading");
    try {
      await photo.current.decode();
      if (!photo.current || !canvas.current) return;
      drawContours(photo.current, canvas.current);
      setContourState("ready");
    } catch {
      setMode("photo");
      setContourState("unavailable");
    }
  }

  return (
    <figure className="pdp-viewer">
      <figcaption className="pdp-viewer-bar">
        <span className="pdp-viewer-label">
          <span className="pdp-frame-icon" aria-hidden="true" />
          Product viewer
        </span>
        {src && (
          <div className="pdp-mode" role="group" aria-label="Viewer mode">
            <button
              type="button"
              aria-pressed={mode === "photo"}
              onClick={() => setMode("photo")}
            >
              Photo
            </button>
            <button
              type="button"
              aria-pressed={mode === "contours"}
              disabled={contourState === "unavailable"}
              onClick={inspectContours}
            >
              Contours
            </button>
          </div>
        )}
      </figcaption>
      <div
        className={src ? "pdp-film" : "pdp-film pdp-film-empty"}
        style={viewStyle(activeView)}
        data-contours={showContours}
        aria-busy={contourState === "loading"}
      >
        {src ? (
          <img
            ref={photo}
            aria-hidden={showContours || undefined}
            src={src}
            alt={
              activeView === fullView
                ? product.name
                : `${product.name}, ${activeView.label.toLowerCase()} close-up`
            }
            width={950}
            height={950}
            fetchPriority="high"
          />
        ) : (
          <span className="pdp-no-image">
            <Icon name="cube" size={48} />
            Image unavailable
          </span>
        )}
        {src && (
          <>
            <canvas
              ref={canvas}
              hidden={!showContours}
              role="img"
              aria-label={`${product.name} contours, ${activeView.label.toLowerCase()}`}
            />
            <span className="pdp-crop-frame" aria-hidden="true" />
            <span className="pdp-magnification" aria-live="polite">
              <Icon name="search" size={15} />
              {activeView.scale.toFixed(1)}×
            </span>
          </>
        )}
      </div>
      {contourState === "unavailable" && (
        <p role="status" className="pdp-viewer-message">
          Contour view is unavailable in this browser.
        </p>
      )}
      {views.length > 1 && src && (
        <div
          className="pdp-presets"
          role="group"
          aria-label="Image detail views"
        >
          {views.map((view, i) => (
            <button
              type="button"
              key={view.label}
              aria-pressed={activeView === view}
              onClick={() => setIndex(i)}
            >
              <span className="pdp-thumb" style={viewStyle(view)}>
                <img src={src} alt="" width={64} height={64} />
              </span>
              <span>{view.label}</span>
            </button>
          ))}
        </div>
      )}
    </figure>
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
  const soldOut = product.availability === "out_of_stock";
  const priced = isPricedProduct(product);
  return (
    <section className="pdp" aria-labelledby="product-title">
      <nav className="pdp-breadcrumb" aria-label="Breadcrumb">
        <a href="/#collection">Robot collection</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{product.name}</span>
      </nav>
      <div className="pdp-layout">
        <ProductViewer product={product} key={`${product.id}/${product.art}`} />
        <div className="pdp-info">
          <div className="pdp-category">
            <i aria-hidden="true" />
            {product.category}
            {priced && (
              <span className="pdp-viewer-sku">
                SKU <b>{product.id}</b>
              </span>
            )}
          </div>
          <h1 id="product-title">{product.name}</h1>
          <p className="pdp-tagline">{product.tagline}</p>
          <div className="pdp-order">
            <div className="pdp-price-line">
              <Price product={product} />
              {priced && <span className="pdp-currency">USD</span>}
              {priced && product.availability && (
                <span className="pdp-stock">
                  {soldOut ? "Out of stock" : "In stock"}
                </span>
              )}
            </div>
            {priced && (
              <button
                type="button"
                className="primary pdp-add"
                disabled={disabled || soldOut}
                onClick={() => onAdd(product)}
              >
                <Icon name="bag" size={19} />
                Add to bag
              </button>
            )}
            <p className="pdp-order-note">
              {!priced
                ? "This model is a design study. Orders are unavailable."
                : checkoutEnabled
                  ? "Checkout records an order request. Payment is handled separately."
                  : "You can save items to your bag. Order requests are currently unavailable."}
            </p>
          </div>
          {product.features.length > 0 && (
            <section
              className="pdp-capabilities"
              aria-labelledby="product-features"
            >
              <h2 id="product-features">
                {priced ? "Features" : "Design details"}
              </h2>
              <ul>
                {product.features.map((feature, i) => (
                  <li key={i}>{feature}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
      <div className="pdp-overview">
        <h2>{priced ? "About this robot" : "About this concept"}</h2>
        <p>{product.description}</p>
        {priced && shoppingPolicies?.shipping && (
          <>
            <h2>Shipping</h2>
            <p>{shoppingPolicies.shipping}</p>
          </>
        )}
        {priced && shoppingPolicies?.returns && (
          <>
            <h2>Returns</h2>
            <p>{shoppingPolicies.returns}</p>
          </>
        )}
      </div>
    </section>
  );
}
