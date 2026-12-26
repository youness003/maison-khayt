import { randomBytes, randomInt } from "node:crypto";

import { and, asc, eq, gte, inArray, lt, sql } from "drizzle-orm";

import type { Db } from "@/db";
import {
  orderItems,
  orders,
  products,
  rateLimits,
  variants,
  type OrderStatus,
} from "@/db/schema";
import { restoreSeedStock } from "@/db/seed";

import { OTHER_CITY } from "./cities";
import { computeTotals } from "./money";
import { NEXT_STATUSES } from "./order-status";
import type { PlaceOrderInput } from "./validation";

export type Shortage = {
  variantId: number;
  /** Null si la pièce n'est plus en vente. */
  name: string | null;
  size: string | null;
  available: number;
};

export type PlaceOrderResult =
  | { ok: true; reference: string; token: string }
  | { ok: false; shortages: Shortage[] };

class OutOfStock extends Error {
  constructor(readonly shortages: Shortage[]) {
    super("Stock insuffisant");
  }
}

// Sans 0/O, 1/I/L ni U : la référence peut se dicter au téléphone.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";

export function createReference() {
  let code = "";
  for (let i = 0; i < 8; i++) code += ALPHABET[randomInt(ALPHABET.length)];
  return `MK-${code}`;
}

export async function placeOrder(db: Db, input: PlaceOrderInput): Promise<PlaceOrderResult> {
  try {
    return await db.transaction(async (tx) => {
      // Deux envois de la même commande passent l'un après l'autre : le second
      // retrouve la commande créée par le premier.
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${input.idempotencyKey}, 0))`,
      );
      const [existing] = await tx
        .select({ reference: orders.reference, token: orders.token })
        .from(orders)
        .where(eq(orders.idempotencyKey, input.idempotencyKey));
      if (existing) return { ok: true, ...existing };

      const rows = await tx
        .select({
          variantId: variants.id,
          size: variants.size,
          name: products.name,
          garment: products.garment,
          unitPriceCents: products.priceCents,
        })
        .from(variants)
        .innerJoin(products, eq(products.id, variants.productId))
        .where(
          and(
            inArray(variants.id, input.lines.map((l) => l.variantId)),
            eq(products.visible, true),
          ),
        );
      const byId = new Map(rows.map((row) => [row.variantId, row]));

      // Toujours dans le même ordre, pour que deux paniers croisés ne se bloquent pas.
      const lines = [...input.lines].sort((a, b) => a.variantId - b.variantId);
      const items = [];
      const shortages: Shortage[] = [];
      for (const line of lines) {
        const row = byId.get(line.variantId);
        if (!row) {
          shortages.push({ variantId: line.variantId, name: null, size: null, available: 0 });
          continue;
        }
        // La condition de stock est dans l'UPDATE : la base arbitre, pas le code.
        const [updated] = await tx
          .update(variants)
          .set({ stock: sql`${variants.stock} - ${line.quantity}` })
          .where(and(eq(variants.id, line.variantId), gte(variants.stock, line.quantity)))
          .returning({ id: variants.id });
        if (updated) {
          items.push({ ...row, quantity: line.quantity });
          continue;
        }
        const [current] = await tx
          .select({ stock: variants.stock })
          .from(variants)
          .where(eq(variants.id, line.variantId));
        shortages.push({
          variantId: line.variantId,
          name: row.name,
          size: row.size,
          available: current?.stock ?? 0,
        });
      }
      // Lever une erreur annule aussi les pièces déjà décomptées.
      if (shortages.length > 0) throw new OutOfStock(shortages);

      const totals = computeTotals(items);
      const { customer } = input;
      const [order] = await tx
        .insert(orders)
        .values({
          reference: createReference(),
          token: randomBytes(32).toString("base64url"),
          idempotencyKey: input.idempotencyKey,
          fullName: customer.fullName,
          phone: customer.phone,
          city: customer.city === OTHER_CITY ? customer.otherCity : customer.city,
          address: customer.address,
          note: customer.note || null,
          subtotalCents: totals.subtotalCents,
          shippingCents: totals.shippingCents,
          totalCents: totals.totalCents,
        })
        .returning({ id: orders.id, reference: orders.reference, token: orders.token });

      await tx.insert(orderItems).values(
        items.map((item) => ({
          orderId: order.id,
          variantId: item.variantId,
          productName: item.name,
          garment: item.garment,
          size: item.size,
          unitPriceCents: item.unitPriceCents,
          quantity: item.quantity,
        })),
      );
      return { ok: true, reference: order.reference, token: order.token };
    });
  } catch (error) {
    if (error instanceof OutOfStock) return { ok: false, shortages: error.shortages };
    throw error;
  }
}

export async function getOrderByToken(db: Db, token: string) {
  if (!/^[\w-]{43}$/.test(token)) return null;
  const order = await db.query.orders.findFirst({ where: eq(orders.token, token) });
  if (!order) return null;
  return { order, items: await getOrderItems(db, order.id) };
}

export function getOrderItems(db: Db, orderId: number) {
  return db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId))
    .orderBy(asc(orderItems.id));
}

/** Ne renvoie ni nom, ni adresse, ni téléphone : seulement de quoi suivre le colis. */
export async function trackOrder(db: Db, reference: string, phone: string) {
  const [order] = await db
    .select({
      id: orders.id,
      reference: orders.reference,
      status: orders.status,
      city: orders.city,
      totalCents: orders.totalCents,
      createdAt: orders.createdAt,
      updatedAt: orders.updatedAt,
    })
    .from(orders)
    .where(and(eq(orders.reference, reference), eq(orders.phone, phone)));
  if (!order) return null;
  const { id, ...rest } = order;
  const items = await getOrderItems(db, id);
  return {
    ...rest,
    items: items.map((item) => ({
      name: item.productName,
      garment: item.garment,
      size: item.size,
      quantity: item.quantity,
    })),
  };
}

export type StatusResult = "ok" | "not-found" | "forbidden";

export async function changeOrderStatus(
  db: Db,
  orderId: number,
  next: OrderStatus,
): Promise<StatusResult> {
  return db.transaction(async (tx) => {
    // Verrou de ligne : deux annulations simultanées ne rendent le stock qu'une fois.
    const [order] = await tx
      .select({ status: orders.status, stockReturned: orders.stockReturned })
      .from(orders)
      .where(eq(orders.id, orderId))
      .for("update");
    if (!order) return "not-found";
    if (!NEXT_STATUSES[order.status].includes(next)) return "forbidden";

    const returnStock = next === "annulee" && !order.stockReturned;
    if (returnStock) {
      const items = await tx
        .select({ variantId: orderItems.variantId, quantity: orderItems.quantity })
        .from(orderItems)
        .where(eq(orderItems.orderId, orderId))
        .orderBy(asc(orderItems.variantId));
      for (const item of items) {
        if (item.variantId === null) continue;
        await tx
          .update(variants)
          .set({ stock: sql`${variants.stock} + ${item.quantity}` })
          .where(eq(variants.id, item.variantId));
      }
    }
    await tx
      .update(orders)
      .set({
        status: next,
        stockReturned: order.stockReturned || returnStock,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, orderId));
    return "ok";
  });
}

export const ORDER_RETENTION_DAYS = 7;

/** Remise à zéro quotidienne de la démonstration. */
export async function resetDemo(db: Db) {
  return db.transaction(async (tx) => {
    const deleted = await tx
      .delete(orders)
      .where(lt(orders.createdAt, sql`now() - make_interval(days => ${ORDER_RETENTION_DAYS})`))
      .returning({ id: orders.id });
    await restoreSeedStock(tx);
    // Le stock vient d'être rendu en bloc : annuler ensuite une commande restante
    // ne doit pas le rendre une deuxième fois.
    await tx.update(orders).set({ stockReturned: true }).where(eq(orders.stockReturned, false));
    await tx.delete(rateLimits).where(lt(rateLimits.resetAt, sql`now()`));
    return { deletedOrders: deleted.length };
  });
}
