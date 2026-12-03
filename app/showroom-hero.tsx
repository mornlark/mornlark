"use client";

import { useRef, useState } from "react";
import type { PointerEvent } from "react";
import {
  campaignImagePath,
  formatPrice,
  isPricedProduct,
  productImagePath,
  productPath,
} from "./catalog-format";
import type { Product } from "./products";
import "./showroom-hero.css";

export function ShopHero({ products }: { products: Product[] }) {
  const priced = products.filter(isPricedProduct);
  const atlas = priced.find((product) => product.art === "atlas");
  const featured = (
    atlas ? [atlas, ...priced.filter((p) => p.id !== atlas.id)] : priced
  ).slice(0, 4);
  const concepts = products
    .filter((product) => !isPricedProduct(product))
    .slice(0, 4);
  const [selection, setSelection] = useState<string>();
  const [failedArt, setFailedArt] = useState<string>();
  const scene = useRef<HTMLDivElement>(null);
  const model =
    [...featured, ...concepts].find((product) => product.id === selection) ||
    featured[0] ||
    concepts[0];
  const preview = model && !isPricedProduct(model);
  const models = preview ? concepts : featured;
  const studioImage = model && productImagePath(model.art);
  const cinematic =
    model && model.art !== failedArt && campaignImagePath(model.art);
  const features = model?.features.slice(0, 2) || [];

  function panImage(event: PointerEvent<HTMLDivElement>) {
    if (
      !scene.current ||
      event.pointerType !== "mouse" ||
      !window.matchMedia(
        "(hover: hover) and (prefers-reduced-motion: no-preference)",
      ).matches
    )
      return;
    const frame = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - frame.left) / frame.width - 0.5) * 12;
    const y = ((event.clientY - frame.top) / frame.height - 0.5) * 6;
    scene.current.style.transform = `scale(1.025) translate(${x}px, ${y}px)`;
  }

  return (
    <section id="showroom" className="showroom" aria-label="Robot showroom">
      <div
        id="showroom-stage"
        onPointerMove={panImage}
        onPointerLeave={() => {
          scene.current?.style.removeProperty("transform");
        }}
        className={
          "showroom-stage" + (cinematic ? " showroom-stage--campaign" : "")
        }
      >
        <div className="showroom-scene" key={model?.id} ref={scene}>
          {cinematic ? (
            <img
              className={
                model.art === "atlas"
                  ? "showroom-campaign"
                  : "showroom-campaign showroom-campaign--full"
              }
              src={cinematic}
              alt=""
              fetchPriority="high"
              onError={() => setFailedArt(model.art)}
            />
          ) : studioImage ? (
            <div className="showroom-studio">
              <img src={studioImage} alt="" fetchPriority="high" />
            </div>
          ) : null}
        </div>
        <div className="showroom-scrim" aria-hidden="true" />
        <div className="showroom-body wrap">
          <div className="showroom-copy" key={model?.id}>
            <div className="showroom-context">
              <span className="showroom-stripes" aria-hidden="true" />
              {preview ? "Concept preview" : "Robotics showroom"}
            </div>
            <h1
              className={
                model && model.name.length > 11
                  ? "showroom-title showroom-title--long"
                  : "showroom-title"
              }
            >
              {model?.name || "The robot shop"}
            </h1>
            {model && <p className="showroom-tagline">{model.tagline}</p>}
            <div className="showroom-actions">
              {model && (
                <a
                  className="showroom-primary"
                  href={productPath(model.id)}
                  aria-label={`Explore ${model.name}`}
                >
                  Explore model
                </a>
              )}
              <a className="showroom-catalog" href="#collection">
                Shop the collection
              </a>
            </div>
          </div>
          {features.length > 0 && (
            <ul
              className="showroom-features"
              aria-label={`${model.name} features`}
            >
              {features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
          )}
          {model && (
            <div className="showroom-caption">
              <span className="showroom-reticle" aria-hidden="true" />
              <span>{model.category}</span>
            </div>
          )}
        </div>
      </div>
      {(models.length > 1 || (concepts.length > 0 && featured.length > 0)) && (
        <div className="showroom-switcher">
          <div className="showroom-navigation wrap">
            {concepts.length > 0 && featured.length > 0 && (
              <div
                className="showroom-groups"
                role="group"
                aria-label="Showroom collection"
              >
                <button
                  type="button"
                  aria-pressed={!preview}
                  onClick={() => setSelection(featured[0].id)}
                >
                  Featured robots
                </button>
                <button
                  type="button"
                  aria-pressed={preview}
                  onClick={() => setSelection(concepts[0].id)}
                >
                  Concept previews
                </button>
              </div>
            )}
            <div
              className="showroom-models"
              role="group"
              aria-label="Featured models"
              style={{
                gridTemplateColumns: `repeat(${models.length}, minmax(0, 1fr))`,
              }}
            >
              {models.map((product) => {
                const selected = product.id === model.id;
                const thumb = productImagePath(product.art);
                return (
                  <button
                    key={product.id}
                    type="button"
                    aria-pressed={selected}
                    aria-controls="showroom-stage"
                    aria-label={`Feature ${product.name}`}
                    onClick={() => setSelection(product.id)}
                  >
                    {thumb && <img src={thumb} width="48" height="48" alt="" />}
                    <span className="showroom-model-name">{product.name}</span>
                    <span className="showroom-model-price">
                      {isPricedProduct(product)
                        ? formatPrice(product.price_cents)
                        : product.category}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
