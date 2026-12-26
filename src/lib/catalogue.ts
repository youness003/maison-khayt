import { asc, eq } from "drizzle-orm";

import type { Db } from "@/db";
import { products, SIZES, variants, type Category, type Size } from "@/db/schema";

export type CatalogueVariant = { id: number; size: Size; stock: number };
export type CatalogueProduct = {
  id: number;
  garment: number;
  slug: string;
  name: string;
  category: Category;
  color: string;
  description: string;
  priceCents: number;
  variants: CatalogueVariant[];
};

/** Tous les produits visibles, dans l'ordre de la collection. */
export async function getCatalogue(db: Db): Promise<CatalogueProduct[]> {
  const rows = await db
    .select({
      id: products.id,
      garment: products.garment,
      slug: products.slug,
      name: products.name,
      category: products.category,
      color: products.color,
      description: products.description,
      priceCents: products.priceCents,
      variantId: variants.id,
      size: variants.size,
      stock: variants.stock,
    })
    .from(products)
    .innerJoin(variants, eq(variants.productId, products.id))
    .where(eq(products.visible, true))
    .orderBy(asc(products.garment));

  const byId = new Map<number, CatalogueProduct>();
  for (const { variantId, size, stock, ...product } of rows) {
    const entry = byId.get(product.id) ?? { ...product, variants: [] };
    entry.variants.push({ id: variantId, size, stock });
    byId.set(product.id, entry);
  }
  const list = [...byId.values()];
  for (const product of list) {
    product.variants.sort((a, b) => SIZES.indexOf(a.size) - SIZES.indexOf(b.size));
  }
  return list;
}
