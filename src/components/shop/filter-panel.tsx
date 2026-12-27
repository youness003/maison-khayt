"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { CATEGORIES, SIZES } from "@/db/constants";
import { PRICE_RANGES, SORTS, type Filters } from "@/lib/filters";

import { ChevronIcon } from "../icons";

const SWATCHES: Record<string, string> = {
  Noir: "#1d1c1b",
  Ivoire: "#efe6d6",
  Bordeaux: "#5e1a22",
  Taupe: "#8c7a68",
  Champagne: "#dcc096",
};

const legend = "text-[14px] font-semibold";
const row = "flex min-h-11 items-center gap-3 text-[15px] lg:min-h-9";
const box = "h-[18px] w-[18px] shrink-0 accent-[#0e0d0c]";

/** Les filtres vivent dans l’URL : la page se partage et le bouton Retour fonctionne. */
export function FilterPanel({
  filters,
  colors,
  count,
}: {
  filters: Filters;
  colors: string[];
  count: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [expanded, setExpanded] = useState(false);
  const active =
    Number(filters.categorie !== null) + filters.taille.length + filters.couleur.length + Number(filters.prix !== null);

  const apply = (form: HTMLFormElement) => {
    const params = new URLSearchParams();
    for (const [key, value] of new FormData(form)) {
      if (typeof value === "string" && value && !(key === "tri" && value === SORTS[0].id)) {
        params.append(key, value);
      }
    }
    const query = params.toString();
    startTransition(() => router.push(query ? `/boutique?${query}` : "/boutique", { scroll: false }));
  };

  // La clé remet les champs à jour quand l’URL change par le bouton Retour ou un lien.
  const key = JSON.stringify(filters);

  return (
    <form
      key={key}
      action="/boutique"
      aria-label="Filtrer la collection"
      aria-busy={pending}
      onChange={(event) => apply(event.currentTarget)}
      onSubmit={(event) => {
        event.preventDefault();
        apply(event.currentTarget);
      }}
      className={`transition-opacity ${pending ? "opacity-60" : ""}`}
    >
      {filters.q && <input type="hidden" name="q" value={filters.q} />}
      <div className="flex items-center justify-between gap-4 border-y border-line py-2 lg:hidden">
        <button
          type="button"
          className="flex min-h-11 items-center gap-2 text-[16px] font-medium"
          aria-expanded={expanded}
          aria-controls="filtres"
          onClick={() => setExpanded((value) => !value)}
        >
          Filtres{active > 0 && ` (${active})`}
          <ChevronIcon className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
        </button>
        <p className="text-[15px] text-muted" role="status">
          {count}
        </p>
      </div>

      <div id="filtres" className={`${expanded ? "grid" : "hidden"} gap-8 pt-6 lg:grid lg:pt-0`}>
        <div>
          <label htmlFor="tri" className={legend}>
            Trier
          </label>
          <select id="tri" name="tri" defaultValue={filters.tri} className="field mt-2 !min-h-11 !py-2 !text-[15px]">
            {SORTS.map((sort) => (
              <option key={sort.id} value={sort.id}>
                {sort.label}
              </option>
            ))}
          </select>
        </div>
        <fieldset>
          <legend className={legend}>Catégorie</legend>
          <div className="mt-1.5">
            {["", ...CATEGORIES].map((category) => (
              <label key={category} className={row}>
                <input
                  type="radio"
                  name="categorie"
                  value={category}
                  defaultChecked={(filters.categorie ?? "") === category}
                  className={box}
                />
                {category || "Toutes"}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className={legend}>Taille disponible</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {SIZES.map((size) => (
              <label key={size} className="size-pill !w-12">
                <input
                  type="checkbox"
                  name="taille"
                  value={size}
                  defaultChecked={filters.taille.includes(size)}
                  className="sr-only"
                />
                {size}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className={legend}>Couleur</legend>
          <div className="mt-1.5">
            {colors.map((color) => (
              <label key={color} className={row}>
                <input
                  type="checkbox"
                  name="couleur"
                  value={color}
                  defaultChecked={filters.couleur.includes(color)}
                  className={box}
                />
                <span
                  aria-hidden="true"
                  className="h-4 w-4 rounded-full border border-ink/20"
                  style={{ background: SWATCHES[color] }}
                />
                {color}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className={legend}>Prix</legend>
          <div className="mt-1.5">
            {[{ id: "", label: "Tous les prix" }, ...PRICE_RANGES].map((range) => (
              <label key={range.id} className={row}>
                <input
                  type="radio"
                  name="prix"
                  value={range.id}
                  defaultChecked={(filters.prix ?? "") === range.id}
                  className={box}
                />
                {range.label}
              </label>
            ))}
          </div>
        </fieldset>
        <noscript>
          <button className="btn btn-small">Appliquer</button>
        </noscript>
      </div>
    </form>
  );
}
