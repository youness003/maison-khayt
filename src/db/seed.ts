import { sql } from "drizzle-orm";

import type { Db, Tx } from "./index";
import { products, SIZES, variants } from "./schema";
import { SEED_PRODUCTS } from "./seed-data";

/** Crée les produits manquants. Ne touche pas à ceux qui existent déjà. */
export async function seedCatalogue(db: Db) {
  await db.transaction(async (tx) => {
    const created = await tx
      .insert(products)
      .values(SEED_PRODUCTS.map((p) => ({
          garment: p.garment,
          slug: p.slug,
          name: p.name,
          category: p.category,
          color: p.color,
          priceCents: p.priceCents,
          description: p.description,
        })))
      .onConflictDoNothing()
      .returning({ id: products.id, garment: products.garment });
    if (created.length === 0) return;
    const stockOf = new Map(SEED_PRODUCTS.map((p) => [p.garment, p.stock]));
    await tx.insert(variants).values(
      created.flatMap(({ id, garment }) =>
        SIZES.map((size) => ({ productId: id, size, stock: stockOf.get(garment)![size] })),
      ),
    );
  });
}

/** Remet chaque taille à son stock de départ, en une seule requête. */
export async function restoreSeedStock(tx: Tx) {
  const rows = SEED_PRODUCTS.flatMap((seed) =>
    SIZES.map((size) => sql`(${seed.garment}::int, ${size}::size, ${seed.stock[size]}::int)`),
  );
  await tx.execute(sql`
    update ${variants} set stock = seed.stock
    from (values ${sql.join(rows, sql`, `)}) as seed(garment, size, stock)
    join ${products} on ${products.garment} = seed.garment
    where ${variants.productId} = ${products.id} and ${variants.size} = seed.size
  `);
}
