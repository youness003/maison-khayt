import type { Metadata } from "next";
import Link from "next/link";

import { FilterPanel } from "@/components/shop/filter-panel";
import { ProductCard } from "@/components/shop/product-card";
import { loadCatalogue } from "@/lib/data";
import { applyFilters, parseFilters } from "@/lib/filters";

export const metadata: Metadata = {
  title: "Boutique",
  description:
    "Toute la collection Maison Khayt : blazers, trenchs et robes longues. Filtrez par catégorie, taille, couleur et prix.",
  alternates: { canonical: "/boutique" },
};

export default async function BoutiquePage({ searchParams }: PageProps<"/boutique">) {
  const catalogue = await loadCatalogue();
  const colors = [...new Set(catalogue.map((p) => p.color))].sort((a, b) => a.localeCompare(b, "fr"));
  const filters = parseFilters(await searchParams, colors);
  const products = applyFilters(catalogue, filters);
  const count = `${products.length} pièce${products.length > 1 ? "s" : ""}`;

  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-24 pt-10 md:px-12 md:pt-16">
      <h1 className="text-[clamp(34px,4.4vw,56px)] font-semibold leading-[1.08] tracking-[-0.035em]">
        {filters.categorie ?? "La collection"}
      </h1>
      {filters.q && (
        <p className="mt-3 text-[16px] text-muted">
          Recherche : « {filters.q} ».{" "}
          <Link href="/boutique" className="link">
            Effacer
          </Link>
        </p>
      )}
      <div className="mt-8 grid gap-x-14 gap-y-8 lg:mt-12 lg:grid-cols-[220px_1fr]">
        <FilterPanel filters={filters} colors={colors} count={count} />
        <div>
          <p role="status" className="mb-8 hidden text-[15px] text-muted lg:block">
            {count}
          </p>
          {products.length === 0 ? (
            <div className="grid justify-items-start gap-4 border-t border-line py-14">
              <h2 className="text-[24px] font-semibold tracking-[-0.02em]">Aucune pièce ne correspond</h2>
              <p className="max-w-[48ch] text-[16px] leading-relaxed text-[#5d554b]">
                Retirez un filtre ou deux : la collection compte {catalogue.length} pièces, et certaines
                tailles partent vite.
              </p>
              <Link href="/boutique" className="btn btn-small mt-2">
                Effacer les filtres
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-14 md:grid-cols-3 md:gap-x-8 md:gap-y-20">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
