import { CATEGORIES, SIZES, type Size } from "@/db/constants";

import type { CatalogueProduct } from "./catalogue";
import { fold } from "./cities";

export const PRICE_RANGES = [
  { id: "moins-1500", label: "Moins de 1 500 DH", min: 0, max: 149_999 },
  { id: "1500-2000", label: "De 1 500 à 2 000 DH", min: 150_000, max: 200_000 },
  { id: "plus-2000", label: "Plus de 2 000 DH", min: 200_001, max: Infinity },
] as const;

export const SORTS = [
  { id: "collection", label: "Ordre de la collection" },
  { id: "prix-croissant", label: "Prix croissant" },
  { id: "prix-decroissant", label: "Prix décroissant" },
  { id: "nom", label: "Nom, de A à Z" },
] as const;

export type Filters = {
  q: string;
  categorie: string | null;
  taille: Size[];
  couleur: string[];
  prix: string | null;
  tri: string;
};

type SearchParams = Record<string, string | string[] | undefined>;
const list = (value: string | string[] | undefined) =>
  value === undefined ? [] : Array.isArray(value) ? value : [value];

/** L’URL vient du visiteur : toute valeur inconnue est ignorée. */
export function parseFilters(params: SearchParams, colors: string[]): Filters {
  const one = (key: string, allowed: readonly string[]) =>
    allowed.find((value) => value === list(params[key])[0]) ?? null;
  return {
    q: (list(params.q)[0] ?? "").slice(0, 60),
    categorie: one("categorie", CATEGORIES),
    taille: SIZES.filter((size) => list(params.taille).includes(size)),
    couleur: colors.filter((color) => list(params.couleur).includes(color)),
    prix: one("prix", PRICE_RANGES.map((r) => r.id)),
    tri: one("tri", SORTS.map((s) => s.id)) ?? SORTS[0].id,
  };
}

/** Chaque mot doit commencer un mot du nom, de la catégorie ou de la couleur. */
export function matchesQuery(product: CatalogueProduct, query: string) {
  const words = fold(query).split(" ").filter(Boolean);
  const haystack = ` ${fold(`${product.name} ${product.category} ${product.color}`)}`;
  return words.every(
    (word) =>
      haystack.includes(` ${word}`) ||
      // « robes », « blazers » : on tolère le pluriel.
      (word.length > 3 && word.endsWith("s") && haystack.includes(` ${word.slice(0, -1)}`)),
  );
}

export function applyFilters(products: CatalogueProduct[], filters: Filters) {
  const range = PRICE_RANGES.find((r) => r.id === filters.prix);
  const result = products.filter(
    (product) =>
      matchesQuery(product, filters.q) &&
      (!filters.categorie || product.category === filters.categorie) &&
      (filters.couleur.length === 0 || filters.couleur.includes(product.color)) &&
      // Une taille ne compte que si elle est disponible.
      (filters.taille.length === 0 ||
        product.variants.some((v) => v.stock > 0 && filters.taille.includes(v.size))) &&
      (!range || (product.priceCents >= range.min && product.priceCents <= range.max)),
  );
  if (filters.tri === "prix-croissant") result.sort((a, b) => a.priceCents - b.priceCents);
  if (filters.tri === "prix-decroissant") result.sort((a, b) => b.priceCents - a.priceCents);
  if (filters.tri === "nom") result.sort((a, b) => a.name.localeCompare(b.name, "fr"));
  return result;
}
