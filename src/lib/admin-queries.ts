import "server-only";

import { and, asc, count, desc, eq, ilike, lte, ne, or, sum } from "drizzle-orm";

import { getDb } from "@/db";
import { orders, products, SIZES, variants, type OrderStatus } from "@/db/schema";

import { normalizePhone } from "./phone";

export const LOW_STOCK = 2;
export const PAGE_SIZE = 20;

/** Tout est calculé à partir des lignes en base : aucun chiffre n’est inventé. */
export async function getOverview() {
  const db = getDb();
  const [byStatus, [revenue], lowStock, recent] = await Promise.all([
    db.select({ status: orders.status, count: count() }).from(orders).groupBy(orders.status),
    db.select({ cents: sum(orders.totalCents).mapWith(Number) }).from(orders).where(ne(orders.status, "annulee")),
    db
      .select({ productId: products.id, name: products.name, garment: products.garment, size: variants.size, stock: variants.stock })
      .from(variants)
      .innerJoin(products, eq(products.id, variants.productId))
      .where(lte(variants.stock, LOW_STOCK))
      .orderBy(asc(variants.stock), asc(products.name), asc(variants.size)),
    listOrders({ search: "", status: null, page: 1, size: 5 }),
  ]);
  const counts = new Map(byStatus.map((row) => [row.status, row.count]));
  return {
    counts,
    total: byStatus.reduce((all, row) => all + row.count, 0),
    revenueCents: revenue.cents ?? 0,
    lowStock,
    recent: recent.rows,
  };
}

export async function listOrders({
  search,
  status,
  page,
  size = PAGE_SIZE,
}: {
  search: string;
  status: OrderStatus | null;
  page: number;
  size?: number;
}) {
  const db = getDb();
  const text = search.trim();
  // « % » et « _ » sont des jokers pour LIKE : on les prend au pied de la lettre.
  const pattern = `%${text.replace(/[\\%_]/g, "\\$&")}%`;
  const phone = normalizePhone(text);
  const where = and(
    status ? eq(orders.status, status) : undefined,
    text
      ? or(
          ilike(orders.reference, pattern),
          ilike(orders.fullName, pattern),
          ilike(orders.city, pattern),
          phone ? eq(orders.phone, phone) : undefined,
        )
      : undefined,
  );
  const [rows, total] = await Promise.all([
    db
      .select({
        id: orders.id,
        reference: orders.reference,
        fullName: orders.fullName,
        city: orders.city,
        totalCents: orders.totalCents,
        status: orders.status,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .where(where)
      .orderBy(desc(orders.createdAt), desc(orders.id))
      .limit(size)
      .offset((page - 1) * size),
    db.$count(orders, where),
  ]);
  return { rows, total, pages: Math.max(1, Math.ceil(total / size)) };
}

export async function getOrder(id: number) {
  return getDb().query.orders.findFirst({ where: eq(orders.id, id) });
}

/** Tous les produits, y compris ceux qui sont masqués. */
export async function listProducts() {
  const db = getDb();
  const [items, stocks] = await Promise.all([
    db.select().from(products).orderBy(asc(products.garment)),
    db.select().from(variants),
  ]);
  return items.map((product) => ({
    ...product,
    variants: stocks
      .filter((v) => v.productId === product.id)
      .sort((a, b) => SIZES.indexOf(a.size) - SIZES.indexOf(b.size)),
  }));
}
