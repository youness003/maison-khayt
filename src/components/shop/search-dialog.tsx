"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { fold } from "@/lib/cities";
import { formatPrice } from "@/lib/money";
import { matchesQuery } from "@/lib/filters";

import { Thumb } from "../garment";
import { CloseIcon, SearchIcon } from "../icons";
import { useOverlay } from "../use-overlay";
import { useShop } from "./shop-provider";

export function SearchDialog() {
  const { panel, closePanel, catalogue } = useShop();
  const open = panel === "search";
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [query, setQuery] = useState("");
  useOverlay(open, ref, closePanel);

  const results = catalogue.filter((product) => matchesQuery(product, query));
  const searching = fold(query) !== "";

  return (
    <>
      <div className="veil" data-open={open} onClick={closePanel} aria-hidden="true" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label="Rechercher une pièce"
        inert={!open}
        tabIndex={-1}
        className={`fixed inset-x-0 top-0 z-70 flex max-h-dvh flex-col border-b border-line bg-paper transition-[transform,visibility] duration-500 ease-rail ${open ? "visible" : "invisible -translate-y-full"}`}
      >
        <form
          role="search"
          className="mx-auto flex w-full max-w-[860px] items-center gap-3 px-5 pb-4 pt-5 md:pt-8"
          onSubmit={(event) => {
            event.preventDefault();
            closePanel();
            router.push(searching ? `/boutique?q=${encodeURIComponent(query.trim())}` : "/boutique");
          }}
        >
          <SearchIcon className="h-6 w-6 shrink-0" />
          <input
            data-autofocus
            type="search"
            enterKeyHint="search"
            aria-label="Nom, couleur ou catégorie"
            placeholder="Trench, bordeaux, robe…"
            maxLength={60}
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="min-w-0 flex-1 border-b border-line bg-transparent py-3 text-[20px] placeholder:text-[#766c60] focus:border-ink focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          <button
            type="button"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#efeae2] hover:bg-line"
            aria-label="Fermer la recherche"
            onClick={closePanel}
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </form>
        <div className="mx-auto w-full max-w-[860px] overflow-y-auto px-5 pb-8">
          <p className="py-2 text-[14px] text-muted" role="status">
            {!searching
              ? "Toute la collection"
              : results.length === 0
                ? `Aucune pièce pour « ${query.trim()} ». Essayez une couleur ou une catégorie.`
                : `${results.length} pièce${results.length > 1 ? "s" : ""}`}
          </p>
          <ul className="grid gap-x-8 sm:grid-cols-2">
            {open &&
              results.map((product) => (
                <li key={product.id} className="border-b border-[#ece6dc]">
                  <Link
                    href={`/produit/${product.slug}`}
                    onClick={closePanel}
                    className="group flex items-center gap-4 py-3"
                  >
                    <Thumb garment={product.garment} width={56} height={72} />
                    <span className="flex-1">
                      <span className="block text-[16px] font-medium group-hover:underline group-hover:underline-offset-4">
                        {product.name}
                      </span>
                      <span className="text-[14px] text-muted">{product.category}</span>
                    </span>
                    <span className="text-[15px] font-semibold tabular-nums">{formatPrice(product.priceCents)}</span>
                  </Link>
                </li>
              ))}
          </ul>
        </div>
      </div>
    </>
  );
}
