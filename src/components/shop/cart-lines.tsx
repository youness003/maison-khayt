"use client";

import Link from "next/link";

import { cartStore } from "@/lib/cart-store";
import { formatPrice, FREE_SHIPPING_FROM_CENTS } from "@/lib/money";
import { MAX_PIECES, MAX_QUANTITY } from "@/lib/validation";

import { Thumb } from "../garment";
import { TrashIcon } from "../icons";
import { QuantityStepper } from "./quantity-stepper";
import { useShop } from "./shop-provider";

/** Lignes du panier, partagées par le tiroir et la page de commande. */
export function CartLines() {
  const { lines, missing, excess } = useShop();
  return (
    <>
      {excess > 0 && (
        <p role="alert" className="my-4 rounded-md bg-tag p-4 text-[14px] leading-relaxed">
          Une commande contient {MAX_PIECES} pièces au maximum. Retirez-en {excess} pour continuer.
        </p>
      )}
      {missing.length > 0 && (
        <div role="alert" className="my-4 rounded-md bg-tag p-4 text-[14px] leading-relaxed">
          <p>
            {missing.length > 1
              ? `${missing.length} pièces de votre panier ne sont plus en vente.`
              : "Une pièce de votre panier n’est plus en vente."}
          </p>
          <button
            type="button"
            className="link mt-1 py-1 font-medium"
            onClick={() => missing.forEach((id) => cartStore.remove(id))}
          >
            Retirer du panier
          </button>
        </div>
      )}
      <ul>
        {lines.map(({ variantId, quantity, product, variant }) => {
          const over = quantity > variant.stock;
          return (
            <li
              key={variantId}
              className="drawer-row grid grid-cols-[76px_minmax(0,1fr)_auto] gap-x-[18px] border-b border-[#ece6dc] pb-[18px] pt-4"
            >
              <Link href={`/produit/${product.slug}`} tabIndex={-1} aria-hidden="true" className="row-span-2">
                <Thumb garment={product.garment} />
              </Link>
              <div>
                <Link href={`/produit/${product.slug}`} className="text-[17px] font-medium leading-snug hover:underline hover:underline-offset-4">
                  {product.name}
                </Link>
                <p className="text-[14px] leading-normal text-[#6f665c]">
                  Taille {variant.size}
                  <br />
                  {formatPrice(product.priceCents)}
                </p>
              </div>
              <p className="text-[16px] font-semibold tabular-nums">
                {formatPrice(product.priceCents * quantity)}
              </p>
              <div className="col-span-2 col-start-2">
                <div className="mt-2.5 flex items-center gap-2">
                  <QuantityStepper
                    label={`Quantité, ${product.name} taille ${variant.size}`}
                    value={quantity}
                    max={Math.min(variant.stock, MAX_QUANTITY)}
                    onChange={(value) => cartStore.setQuantity(variantId, value)}
                  />
                  <button
                    type="button"
                    className="grid h-11 w-11 place-items-center rounded-full text-[#6f665c] transition-colors hover:bg-tag hover:text-ink"
                    aria-label={`Supprimer ${product.name} taille ${variant.size}`}
                    onClick={() => cartStore.remove(variantId)}
                  >
                    <TrashIcon className="h-5 w-5" />
                  </button>
                </div>
                {over && (
                  <p role="alert" className="mt-2 text-[14px] leading-snug text-alert">
                    {variant.stock === 0
                      ? "Cette taille est épuisée. Supprimez-la pour continuer. "
                      : `Il n’en reste que ${variant.stock}. `}
                    {variant.stock > 0 && (
                      <button
                        type="button"
                        className="link font-medium"
                        onClick={() => cartStore.setQuantity(variantId, variant.stock)}
                      >
                        Ajuster à {variant.stock}
                      </button>
                    )}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function FreeShippingNote() {
  const { totals } = useShop();
  const left = totals.untilFreeShippingCents;
  const progress = Math.min(1, totals.subtotalCents / FREE_SHIPPING_FROM_CENTS);
  return (
    <div>
      <p className="text-[14px]">
        {left > 0 ? (
          <>
            Plus que <strong className="font-semibold">{formatPrice(left)}</strong> pour la livraison
            offerte
          </>
        ) : (
          "La livraison est offerte"
        )}
      </p>
      <div className="mt-2 h-[3px] overflow-hidden rounded-full bg-[#dcd4c8]" aria-hidden="true">
        <div
          className="h-full origin-left bg-gold transition-transform duration-500 ease-rail"
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>
    </div>
  );
}
