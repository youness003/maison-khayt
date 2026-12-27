"use client";

import Link from "next/link";
import { useRef, useState } from "react";

import { cartStore } from "@/lib/cart-store";
import type { CatalogueProduct } from "@/lib/catalogue";
import type { View } from "@/lib/garments";
import { FREE_SHIPPING_FROM_CENTS, formatPrice, SHIPPING_CENTS } from "@/lib/money";
import { MAX_QUANTITY } from "@/lib/validation";

import { Face, garmentLabel, Thumb } from "../garment";
import { CloseIcon } from "../icons";
import { bounceBag, prefersReducedMotion, prepareFlight } from "./fly-to-bag";
import { useShop } from "./shop-provider";
import { firstAvailable, SizePicker } from "./size-picker";

const VIEWS: { id: View; label: string }[] = [
  { id: "front", label: "Face" },
  { id: "back", label: "Dos" },
  { id: "side", label: "Profil" },
];

const SIZE_GUIDE = [
  ["S", "84 à 88", "66 à 70", "92 à 96"],
  ["M", "89 à 93", "71 à 75", "97 à 101"],
  ["L", "94 à 99", "76 à 81", "102 à 107"],
  ["XL", "100 à 106", "82 à 88", "108 à 114"],
];

export function ProductView({ product: initial }: { product: CatalogueProduct }) {
  const { catalogue, announce } = useShop();
  // Le catalogue partagé est relu à chaque ouverture du panier : son stock est plus frais.
  const product = catalogue.find((p) => p.id === initial.id) ?? initial;
  const [view, setView] = useState<View>("front");
  const [choice, setChoice] = useState<number | null>(null);
  const [state, setState] = useState<"idle" | "adding">("idle");
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const guideRef = useRef<HTMLDialogElement>(null);

  const variantId = choice ?? firstAvailable(product.variants);
  const variant = product.variants.find((v) => v.id === variantId);

  const add = async () => {
    if (state === "adding" || !variant) return;
    const inCart = cartStore.get().find((l) => l.variantId === variant.id)?.quantity ?? 0;
    if (inCart >= Math.min(variant.stock, MAX_QUANTITY)) {
      setMessage({
        kind: "error",
        text: `Vous avez déjà ${inCart} pièce${inCart > 1 ? "s" : ""} en taille ${variant.size} : c’est tout ce qu’il nous reste.`,
      });
      return;
    }
    setMessage(null);
    setState("adding");
    if (!prefersReducedMotion()) await new Promise((resolve) => window.setTimeout(resolve, 500));
    const face = frameRef.current?.querySelector<HTMLElement>('[data-shown="true"]');
    const fly = face ? prepareFlight(face) : async () => {};
    setState("idle");
    try {
      await fly();
    } finally {
      cartStore.add(variant.id);
      setMessage({ kind: "ok", text: `Taille ${variant.size} ajoutée au panier.` });
      announce(`${product.name}, taille ${variant.size}, ajouté au panier.`);
      bounceBag();
    }
  };

  return (
    <div className="mt-4 grid gap-x-16 gap-y-10 lg:grid-cols-[1.25fr_1fr]">
      <div className="grid gap-5 md:grid-cols-[auto_1fr]">
        <div className="order-2 flex gap-3 md:order-1 md:flex-col" role="group" aria-label="Vue">
          {VIEWS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={view === item.id}
              onClick={() => setView(item.id)}
              className="group grid gap-1.5 text-[14px] text-muted aria-pressed:text-ink"
            >
              <span className="block border-[1.5px] border-transparent transition-colors group-hover:border-line group-aria-pressed:border-ink">
                <Thumb garment={product.garment} view={item.id} width={72} height={96} />
              </span>
              {item.label}
            </button>
          ))}
        </div>
        <div className="product-frame order-1 md:order-2">
          <div ref={frameRef} className="product-hang">
            <div className="rod" />
            <div className="hook">
              {VIEWS.map(({ id }) => (
                <Face
                  key={id}
                  garment={product.garment}
                  view={id}
                  shown={view === id}
                  label={view === id ? garmentLabel(product.name, id) : undefined}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-[520px] lg:pt-14">
        <h1 className="text-[clamp(30px,3.2vw,42px)] font-semibold leading-[1.1] tracking-[-0.03em]">
          {product.name}
        </h1>
        <p className="mt-3 text-[22px] font-semibold tabular-nums">{formatPrice(product.priceCents)}</p>
        <p className="mt-6 max-w-[60ch] text-[16px] leading-[1.65] text-[#4f473e]">{product.description}</p>

        <div className="mt-8">
          <SizePicker
            name="taille"
            variants={product.variants}
            value={variantId}
            onChange={(id) => {
              setChoice(id);
              setMessage(null);
            }}
            legendClassName="mb-3 text-[15px] font-semibold"
          />
          <div className="mt-3 flex min-h-11 flex-wrap items-center justify-between gap-x-6">
            <p className="text-[15px] text-[#5d554b]" aria-live="polite">
              {!variant
                ? "Toutes les tailles sont épuisées."
                : variant.stock <= 2
                  ? `Plus que ${variant.stock} en taille ${variant.size}`
                  : `Taille ${variant.size} en stock`}
            </p>
            <button type="button" className="link py-2 text-[15px]" onClick={() => guideRef.current?.showModal()}>
              Guide des tailles
            </button>
          </div>
        </div>

        <button
          type="button"
          className="btn mt-5 w-full !min-h-[58px]"
          aria-disabled={state === "adding" || !variant}
          onClick={add}
        >
          {state === "adding" && <span className="spinner" aria-hidden="true" />}
          {!variant ? "Épuisé" : state === "adding" ? "Ajout…" : "Ajouter au panier"}
        </button>
        {message && (
          <p
            role={message.kind === "error" ? "alert" : undefined}
            className={`mt-3 text-[15px] ${message.kind === "error" ? "text-alert" : "text-ok"}`}
          >
            {message.text}
          </p>
        )}

        <dl className="mt-8 grid gap-3 border-t border-line pt-6 text-[15px] leading-relaxed">
          {[
            ["Couleur", product.color],
            ["Livraison", `${formatPrice(SHIPPING_CENTS)}, offerte dès ${formatPrice(FREE_SHIPPING_FROM_CENTS)}`],
            ["Paiement", "En espèces, à la livraison"],
          ].map(([term, value]) => (
            <div key={term} className="grid grid-cols-[110px_1fr]">
              <dt className="text-muted">{term}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <Link href="/livraison-retours" className="link mt-5 inline-block py-2 text-[15px]">
          Livraison et retours en détail
        </Link>
      </div>

      <dialog
        ref={guideRef}
        aria-labelledby="titre-guide"
        className="m-auto w-[min(560px,calc(100vw-32px))] rounded-lg bg-paper p-6 text-ink backdrop:bg-ink/40 sm:p-9"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="titre-guide" className="text-[24px] font-semibold tracking-[-0.02em]">
            Guide des tailles
          </h2>
          <button
            type="button"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#efeae2] hover:bg-line"
            aria-label="Fermer le guide"
            onClick={() => guideRef.current?.close()}
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>
        <p className="mt-2 text-[15px] leading-relaxed text-[#5d554b]">
          Mesures du corps, en centimètres. Entre deux tailles, prenez la plus grande pour un trench ou un
          blazer.
        </p>
        <table className="mt-5 w-full text-left text-[15px] tabular-nums">
          <thead>
            <tr className="border-b border-ink">
              {["Taille", "Poitrine", "Taille (tour)", "Hanches"].map((heading) => (
                <th key={heading} scope="col" className="py-2.5 pr-2 text-[14px] font-semibold">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SIZE_GUIDE.map(([size, ...values]) => (
              <tr key={size} className="border-b border-line">
                <th scope="row" className="py-2.5 font-semibold">
                  {size}
                </th>
                {values.map((value, i) => (
                  <td key={i} className="py-2.5 pr-2">
                    {value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </dialog>
    </div>
  );
}
