"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import type { CatalogueProduct } from "@/lib/catalogue";
import { designUnit } from "@/lib/design-unit";
import { crop } from "@/lib/garments";
import { formatPrice } from "@/lib/money";

import { Face } from "../garment";
import { ArrowIcon } from "../icons";
import { useShop } from "../shop/shop-provider";
import { SiteHeader } from "../site-header";
import { QuickView, type Shown } from "./quick-view";
import { loadSheet, RailEngine } from "./rail-engine";
import "./rail.css";

/** Ordre des vêtements sur la tringle (index de planche). */
const SEQUENCE = [0, 1, 2, 3, 4, 0, 5, 6, 7, 0, 4, 1, 2, 3, 5, 6, 7, 1, 4, 3];
const TAG_ANGLES = [-5, 4, -3, 6, -4, 3, -6, 4, -3, 5];
/** Du noir au beige clair ; le dernier mot porte un dégradé (voir rail.css). */
const TITLE = [
  ["Des", "#141210"],
  ["silhouettes", "#34302a"],
  ["qui", "#54493f"],
  ["tombent", "#75675a"],
  ["juste.", undefined],
] as const;

export function RailHero() {
  const { catalogue, closePanel } = useShop();
  const heroRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<RailEngine | null>(null);
  const introPlayed = useRef(false);
  const pointerType = useRef("mouse");
  const busyRef = useRef(false);

  const pieces = useMemo(() => {
    const byGarment = new Map(catalogue.map((p, position) => [p.garment, { product: p, position }]));
    const seen = new Set<number>();
    return SEQUENCE.flatMap((k) => {
      const found = byGarment.get(k);
      if (!found) return [];
      const repeat = seen.has(k);
      seen.add(k);
      return [{ ...found, repeat }];
    });
  }, [catalogue]);
  // La tringle n’est reconstruite que si la liste des vêtements change vraiment.
  const signature = pieces.map((piece) => piece.product.garment).join();

  const [shown, setShown] = useState<Shown | null>(null);
  const lastOpened = useRef({ index: -1, token: 0 });
  const [open, setOpen] = useState(false);

  const labels = useRef<{ name: string; price: string }[]>([]);
  useEffect(() => {
    labels.current = pieces.map(({ product }) => ({
      name: product.name,
      price: formatPrice(product.priceCents),
    }));
  }, [pieces]);

  useEffect(() => {
    const hero = heroRef.current!;
    const stage = stageRef.current!;
    const hint = hintRef.current!;
    const engine = new RailEngine(
      {
        hero,
        stage,
        pieces: [...stage.querySelectorAll<HTMLElement>(".g")],
        curves: [...stage.querySelectorAll<SVGPathElement>(".rail-curve path")],
        thumb: stage.querySelector<HTMLElement>(".rail-progress i")!,
      },
      (index) => {
        hint.toggleAttribute("data-active", index >= 0);
        const label = labels.current[index];
        if (!label) return;
        hint.querySelector("b")!.textContent = label.name;
        hint.querySelector("span[data-price]")!.textContent = label.price;
      },
    );
    engineRef.current = engine;

    let cancelled = false;
    let failsafe = 0;
    const intro = () => {
      if (cancelled || introPlayed.current) return;
      introPlayed.current = true;
      window.clearTimeout(failsafe);
      stage.removeAttribute("data-loading");
      engine.playIntro();
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      stage.querySelectorAll(".rail-title span span").forEach((word, j) =>
        word.animate(
          [
            { filter: "blur(12px)", opacity: 0, transform: `translateY(${6 * designUnit()}px)` },
            { filter: "blur(0)", opacity: 1, transform: "none" },
          ],
          { duration: 820, delay: 60 + j * 110, easing: "cubic-bezier(.25,.8,.3,1)", fill: "backwards" },
        ),
      );
      stage.querySelectorAll(".rail-foot").forEach((element, j) =>
        element.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 420,
          delay: 600 + j * 80,
          easing: "ease-out",
          fill: "backwards",
        }),
      );
    };
    if (!introPlayed.current) {
      failsafe = window.setTimeout(intro, 2500);
      void Promise.all([document.fonts.ready, loadSheet("side"), loadSheet("front")]).then(intro);
      void loadSheet("back");
    }
    return () => {
      cancelled = true;
      window.clearTimeout(failsafe);
      engine.destroy();
      engineRef.current = null;
    };
  }, [signature]);

  const openPiece = useCallback(
    (index: number, product: CatalogueProduct) => {
      const engine = engineRef.current;
      if (!engine || busyRef.current) return;
      const from = engine.originOf(index, product.garment);
      closePanel();
      // Si la fermeture précédente est encore en vol, sa pièce revient tout de suite.
      const { index: previous, token } = lastOpened.current;
      if (previous >= 0) engine.setHidden(previous, false);
      engine.setHidden(index, true);
      lastOpened.current = { index, token: token + 1 };
      setShown({ index, productId: product.id, from, token: token + 1 });
      engine.setHover(-1);
      setOpen(true);
    },
    [closePanel],
  );

  return (
    <section
      ref={heroRef}
      className="rail-hero"
      aria-label="Nouvelle collection"
      style={{ "--n": pieces.length } as CSSProperties}
    >
      <div
        ref={stageRef}
        className="rail-stage"
        data-loading=""
        data-behind={open ? "" : undefined}
        inert={open}
        onPointerDown={(event) => {
          pointerType.current = event.pointerType;
          if (event.pointerType !== "mouse" && !(event.target as Element).closest(".rail-hit")) {
            engineRef.current?.setHover(-1);
          }
        }}
      >
        <SiteHeader variant="hero" />

        <p className="rail-eyebrow">
          <span>NOUVELLE COLLECTION</span>
          <i aria-hidden="true" />
          <span>SOIRÉE &amp; TAILLEUR</span>
        </p>
        <h1 className="rail-title">
          <span className="sr-only">Des silhouettes qui tombent juste.</span>
          <span className="contents" aria-hidden="true">
            {TITLE.map(([word, color]) => (
              <span key={word} style={{ color }}>
                {word}
              </span>
            ))}
          </span>
        </h1>

        <div className="rail-zone" data-rail-surface />
        <svg className="rail-curve" aria-hidden="true">
          <defs>
            <linearGradient id="tringle" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#E9DCBC" />
              <stop offset=".45" stopColor="#C2A877" />
              <stop offset="1" stopColor="#7F6743" />
            </linearGradient>
          </defs>
          <path />
          <path stroke="url(#tringle)" />
          <path />
        </svg>

        {pieces.map(({ product, repeat }, index) => (
          <div
            key={index}
            className="g"
            style={{ "--bottom": crop(product.garment, "side").height } as CSSProperties}
          >
            <div className="floor-shadow" />
            <div className="drop">
              <div className="sway">
                <div className="lift">
                  <Face garment={product.garment} view="side" />
                  <Face garment={product.garment} view="front" />
                  <span
                    className="price-tag"
                    aria-hidden="true"
                    style={{ rotate: `${TAG_ANGLES[index % TAG_ANGLES.length]}deg` }}
                  >
                    {formatPrice(product.priceCents)}
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              className="rail-hit"
              data-rail-surface
              data-product={product.slug}
              aria-label={`${product.name}, ${formatPrice(product.priceCents)}`}
              aria-haspopup="dialog"
              // Vingt cintres mais huit pièces : chacune n’est annoncée qu’une fois.
              aria-hidden={repeat || undefined}
              tabIndex={repeat ? -1 : undefined}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse" && !busyRef.current) engineRef.current?.setHover(index);
              }}
              onPointerLeave={(event) => {
                if (event.pointerType === "mouse" && engineRef.current?.hoveredIndex === index) {
                  engineRef.current.setHover(-1);
                }
              }}
              onFocus={(event) => {
                const { returning } = event.currentTarget.dataset;
                delete event.currentTarget.dataset.returning;
                if (!event.currentTarget.matches(":focus-visible")) return;
                if (returning === undefined) engineRef.current?.reveal(index);
                else if (returning !== String(index)) return;
                engineRef.current?.setHover(index);
              }}
              onBlur={() => {
                if (engineRef.current?.hoveredIndex === index) engineRef.current.setHover(-1);
              }}
              onClick={(event) => {
                const touch = event.detail > 0 && pointerType.current !== "mouse";
                if (touch && engineRef.current?.hoveredIndex !== index) {
                  engineRef.current?.setHover(index);
                  return;
                }
                openPiece(index, product);
              }}
            />
          </div>
        ))}

        <div ref={hintRef} className="rail-hint rail-foot">
          <p className="hint">
            <span className="hint-mouse">Survolez une pièce · cliquez pour la voir de près</span>
            <span className="hint-touch">Touchez une pièce · touchez encore pour l’ouvrir</span>
          </p>
          <p className="label" aria-hidden="true">
            <b />
            <span data-price />
          </p>
        </div>
        <div className="rail-progress rail-foot" aria-hidden="true">
          <i />
        </div>
        <div className="rail-copy rail-foot">
          <p>
            Coupé pour tomber juste.
            <br />
            Livré partout au Maroc.
          </p>
          <Link href="/boutique">
            Voir la collection
            <ArrowIcon />
          </Link>
        </div>
      </div>

      <QuickView
        shown={shown}
        fallback={pieces[0]?.product}
        open={open}
        setOpen={setOpen}
        engineRef={engineRef}
        busyRef={busyRef}
      />
    </section>
  );
}
