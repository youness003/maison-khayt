"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";

import { formatPrice } from "@/lib/money";

import { CloseIcon } from "../icons";
import { useOverlay } from "../use-overlay";
import { CartLines, FreeShippingNote } from "./cart-lines";
import { useShop } from "./shop-provider";

const WIDE = "(min-width: 1100px)";
const subscribeWide = (notify: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};

export function CartDrawer() {
  const { panel, closePanel, lines, missing, count, excess, totals } = useShop();
  const open = panel === "cart";
  const ref = useRef<HTMLElement>(null);
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches, () => false);
  // Seul l’accueil, sur grand écran, se décale. Ailleurs le tiroir passe par-dessus.
  const shift = usePathname() === "/" && wide;

  useOverlay(open, ref, closePanel, { lock: !shift });

  useEffect(() => {
    document.documentElement.toggleAttribute("data-cart-shift", open && shift);
    return () => document.documentElement.removeAttribute("data-cart-shift");
  }, [open, shift]);

  const empty = lines.length === 0 && missing.length === 0;
  const blocked =
    lines.length === 0 || missing.length > 0 || excess > 0 || lines.some((l) => l.quantity > l.variant.stock);

  return (
    <>
      <div className="veil" data-open={open && !shift} onClick={closePanel} aria-hidden="true" />
      <aside
        ref={ref}
        className="drawer"
        data-open={open}
        role="dialog"
        aria-modal={!shift}
        aria-labelledby="titre-panier"
        inert={!open}
        tabIndex={-1}
      >
        <div className="flex items-center gap-3 px-6 pb-4 pt-6 sm:px-9 sm:pt-8">
          <h2 id="titre-panier" className="text-[27px] font-bold tracking-[-0.02em]">
            Panier
          </h2>
          {count > 0 && (
            <span className="grid h-6 min-w-6 place-items-center rounded-full bg-[#e9e3da] px-1.5 text-[12.5px] font-semibold">
              {count}
            </span>
          )}
          <button
            type="button"
            data-autofocus
            className="ml-auto grid h-11 w-11 place-items-center rounded-full bg-[#efeae2] transition-colors hover:bg-line"
            aria-label="Fermer le panier"
            onClick={closePanel}
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 sm:px-9">
          {empty ? (
            <div className="grid h-full content-center justify-items-center gap-5 pb-16 text-center">
              <div className="w-40">
                <div className="rod" />
                <svg viewBox="0 0 160 70" className="w-full" fill="none" stroke="#7F6743" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M80 0v18M80 18 38 44c-4 3-2 8 3 8h78c5 0 7-5 3-8L80 18Z" />
                </svg>
              </div>
              <p className="text-[17px] font-medium">Votre panier est vide</p>
              <Link href="/boutique" className="btn btn-small" onClick={closePanel}>
                Voir la collection
              </Link>
            </div>
          ) : (
            open && <CartLines />
          )}
        </div>

        {!empty && (
          <div className="border-t border-line px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5 sm:px-9">
            <FreeShippingNote />
            <dl className="mt-4 grid gap-1.5 text-[15px]">
              <div className="flex justify-between">
                <dt className="text-[#6f665c]">Livraison</dt>
                <dd>{totals.shippingCents === 0 ? "Offerte" : formatPrice(totals.shippingCents)}</dd>
              </div>
              <div className="flex items-baseline justify-between">
                <dt className="font-medium">Total</dt>
                <dd className="text-[20px] font-semibold tabular-nums">{formatPrice(totals.totalCents)}</dd>
              </div>
            </dl>
            <p className="mb-4 mt-1 text-[13px] text-[#6f665c]">Paiement à la livraison.</p>
            {blocked ? (
              <button type="button" className="btn w-full !rounded-[3px]" disabled>
                Ajustez votre panier pour commander
              </button>
            ) : (
              <Link href="/commande" className="btn w-full !rounded-[3px]" onClick={closePanel}>
                Commander
              </Link>
            )}
          </div>
        )}
      </aside>
    </>
  );
}
