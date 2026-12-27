"use client";

import Link from "next/link";
import {
  useCallback,
  useLayoutEffect,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";

import { cartStore } from "@/lib/cart-store";
import type { CatalogueProduct } from "@/lib/catalogue";
import { designUnit } from "@/lib/design-unit";
import { tallest } from "@/lib/garments";
import { formatPrice } from "@/lib/money";
import { MAX_QUANTITY } from "@/lib/validation";

import { Face, garmentLabel } from "../garment";
import { bounceBag, prefersReducedMotion, prepareFlight } from "../shop/fly-to-bag";
import { useShop } from "../shop/shop-provider";
import { firstAvailable, SizePicker } from "../shop/size-picker";
import { useOverlay } from "../use-overlay";
import { loadSheet, type Origin, type RailEngine } from "./rail-engine";

export type Shown = { index: number; productId: number; from: Origin; token: number };
type Side = "front" | "back";

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));
const order = (j: number) => ({ "--j": j }) as CSSProperties;

type Props = {
  shown: Shown | null;
  /** Produit affiché (caché) avant la première ouverture, pour que les transitions jouent. */
  fallback: CatalogueProduct | undefined;
  open: boolean;
  setOpen: (open: boolean) => void;
  engineRef: RefObject<RailEngine | null>;
  busyRef: RefObject<boolean>;
};

export function QuickView({ shown, fallback, open, setOpen, engineRef, busyRef }: Props) {
  const { catalogue, announce } = useShop();
  const dialogRef = useRef<HTMLDivElement>(null);
  const infoRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);
  /** Jeton de la dernière ouverture : une fermeture tardive ne peut pas effacer la suivante. */
  const latest = useRef(0);

  const [visibleToken, setVisibleToken] = useState(0);
  const [side, setSide] = useState<Side>("front");
  const [choice, setChoice] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");

  // Nouvelle ouverture : tout repart de la vue de face et de la première taille disponible.
  const [seenToken, setSeenToken] = useState(0);
  if (shown && shown.token !== seenToken) {
    setSeenToken(shown.token);
    setVisibleToken(shown.token);
    setSide("front");
    setChoice(null);
    setError("");
  }

  const product = catalogue.find((p) => p.id === shown?.productId) ?? fallback;
  const position = product ? catalogue.indexOf(product) + 1 : 0;
  const variantId = choice ?? (product ? firstAvailable(product.variants) : null);
  const variant = product?.variants.find((v) => v.id === variantId);

  /** Sur téléphone, la plus grande échelle qui tient au-dessus du panneau. */
  const fit = useCallback((garment: number) => {
    const image = imageRef.current;
    const info = infoRef.current;
    if (!image || !info) return;
    if (window.innerWidth > 820) {
      image.style.removeProperty("--s");
      return;
    }
    const u = designUnit();
    const room = info.offsetTop - image.offsetTop - 20 * u;
    image.style.setProperty("--s", `${Math.min(0.46 * u, room / tallest(garment, ["front", "back"]))}px`);
  }, []);

  /** Transformation qui pose l’image sur la pièce de la tringle. */
  const poseOn = useCallback((origin: Origin) => {
    const image = imageRef.current!;
    const height = image.querySelector<HTMLElement>('[data-view="front"]')!.offsetHeight;
    const dx = origin.x - image.offsetLeft;
    const dy = origin.y - image.offsetTop;
    return `translate(${dx}px, ${dy}px) scale(${origin.height / height})`;
  }, []);

  const garment = product?.garment;
  const token = shown?.token ?? 0;
  useLayoutEffect(() => {
    const image = imageRef.current;
    if (!shown || !image || garment === undefined) return;
    latest.current = token;
    image.getAnimations().forEach((animation) => animation.cancel());
    fit(garment);
    if (!prefersReducedMotion()) {
      image.animate(
        [
          { transform: poseOn(shown.from), opacity: 0.6 },
          { transform: "none", opacity: 1 },
        ],
        { duration: 700, easing: "cubic-bezier(.22,1,.36,1)" },
      );
    }
    // Une animation par ouverture, et une seule.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    if (!open || garment === undefined) return;
    const onResize = () => fit(garment);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [open, garment, fit]);

  const close = useCallback(() => {
    const image = imageRef.current;
    const engine = engineRef.current;
    if (busyRef.current || !shown) return;
    setOpen(false);
    const finish = () => {
      if (latest.current !== shown.token) return;
      engine?.setHidden(shown.index, false);
      setVisibleToken(0);
    };
    if (!image || !engine || garment === undefined || prefersReducedMotion()) return finish();
    const now = getComputedStyle(image);
    const from = { transform: now.transform, opacity: now.opacity };
    image.getAnimations().forEach((animation) => animation.cancel());
    image
      .animate([from, { transform: poseOn(engine.originOf(shown.index, garment)), opacity: 0 }], {
        duration: 520,
        easing: "cubic-bezier(.55,0,.2,1)",
        fill: "forwards",
      })
      .finished.then(finish, () => {});
  }, [busyRef, engineRef, garment, poseOn, setOpen, shown]);

  useOverlay(open, dialogRef, close, {
    returnFocus: () => {
      // Les cintres répétés sont cachés aux lecteurs d’écran : on vise la première occurrence.
      const slug = product?.slug;
      const hit = document.querySelector<HTMLElement>(`.rail-hit[data-product="${slug}"]:not([aria-hidden])`);
      // Le retour du focus ne doit pas faire courir la tringle (voir onFocus dans rail-hero).
      if (hit) hit.dataset.returning = String(shown?.index);
      return hit;
    },
  });

  const show = (next: Side) => {
    void loadSheet(next).then(() => setSide(next));
  };

  const addToCart = async () => {
    if (busyRef.current || !shown || !product || !variant) return;
    const inCart = cartStore.get().find((l) => l.variantId === variant.id)?.quantity ?? 0;
    if (inCart >= Math.min(variant.stock, MAX_QUANTITY)) {
      setError(`Vous avez déjà ${inCart} pièce${inCart > 1 ? "s" : ""} en taille ${variant.size} : c’est tout ce qu’il nous reste.`);
      return;
    }
    setError("");
    busyRef.current = true;
    setAdding(true);
    if (!prefersReducedMotion()) await wait(1000);
    const face = imageRef.current?.querySelector<HTMLElement>('[data-shown="true"]');
    const fly = face ? prepareFlight(face) : async () => {};
    busyRef.current = false;
    setAdding(false);
    setOpen(false);
    setVisibleToken(0);
    engineRef.current?.rehang(shown.index);
    try {
      await fly();
    } finally {
      cartStore.add(variant.id);
      announce(`${product.name}, taille ${variant.size}, ajouté au panier.`);
      bounceBag();
    }
  };

  if (!product) return null;
  const imageVisible = shown !== null && visibleToken === shown.token;

  return (
    <>
      <div
        ref={dialogRef}
        className="qv"
        role="dialog"
        aria-modal="true"
        aria-labelledby="qv-nom"
        data-open={open}
        inert={!open}
        tabIndex={-1}
      >
        <div className="qv-rod" aria-hidden="true" />
        <button type="button" className="qv-close" data-autofocus onClick={close}>
          Fermer <span aria-hidden="true">×</span>
        </button>
        <div ref={infoRef} className="qv-info">
          <p className="qv-counter" style={order(0)}>
            {position} / {catalogue.length}
          </p>
          <h2 id="qv-nom" className="qv-name" style={order(1)}>
            {product.name}
          </h2>
          <p className="qv-price" style={order(2)}>
            {formatPrice(product.priceCents)}
          </p>
          <div className="qv-tabs" role="group" aria-label="Vue" style={order(3)}>
            <button type="button" aria-pressed={side === "front"} onClick={() => show("front")}>
              Face
            </button>
            <button type="button" aria-pressed={side === "back"} onClick={() => show("back")}>
              Dos
            </button>
          </div>
          <div className="qv-sizes" style={order(4)}>
            <SizePicker
              name="qv-taille"
              variants={product.variants}
              value={variantId}
              onChange={(id) => {
                setChoice(id);
                setError("");
              }}
            />
          </div>
          <div style={order(6)}>
            <button
              type="button"
              className="qv-add"
              aria-disabled={adding || !variant}
              onClick={addToCart}
            >
              {adding && <span className="spinner" aria-hidden="true" />}
              {adding ? "Ajout…" : variant ? "Ajouter au panier" : "Épuisé"}
            </button>
            {error && (
              <p role="alert" className="qv-error">
                {error}
              </p>
            )}
          </div>
          <p className="qv-meta" style={order(7)}>
            <span>{product.name}</span>
            <Link href={`/produit/${product.slug}`} className="link">
              Voir la fiche produit
            </Link>
          </p>
        </div>
      </div>
      <div className="qv-flight" hidden={!imageVisible}>
        <div ref={imageRef} className="qv-img">
          <Face garment={product.garment} view="front" shown={side === "front"} label={side === "front" ? garmentLabel(product.name, "front") : undefined} />
          <Face garment={product.garment} view="back" shown={side === "back"} label={side === "back" ? garmentLabel(product.name, "back") : undefined} />
        </div>
      </div>
    </>
  );
}
