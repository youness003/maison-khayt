import { and, eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { orderItems, orders, products, variants, type Size } from "@/db/schema";
import {
  changeOrderStatus,
  getOrderByToken,
  placeOrder,
  resetDemo,
  trackOrder,
} from "@/lib/orders";
import { consumeLimit, LIMITS } from "@/lib/rate-limit";
import { placeOrderSchema } from "@/lib/validation";

import { openTestDb, prepareSchema, resetTestDb } from "../test-db";

const { db, pool } = openTestDb();

async function variant(slug: string, size: Size) {
  const [row] = await db
    .select({ id: variants.id, stock: variants.stock })
    .from(variants)
    .innerJoin(products, eq(products.id, variants.productId))
    .where(and(eq(products.slug, slug), eq(variants.size, size)));
  return row;
}

const input = (lines: object[], extra: object = {}) =>
  placeOrderSchema.parse({
    idempotencyKey: crypto.randomUUID(),
    customer: {
      fullName: "Test Client",
      phone: "0612345678",
      city: "Casablanca",
      address: "12 rue de la Démo, Maârif",
    },
    lines,
    ...extra,
  });

async function order(lines: object[], extra?: object) {
  const result = await placeOrder(db, input(lines, extra));
  if (!result.ok) throw new Error("commande refusée");
  const found = await getOrderByToken(db, result.token);
  return found!.order;
}

beforeAll(() => prepareSchema(db));
beforeEach(() => resetTestDb(db));
afterAll(() => pool.end());

describe("passer commande", () => {
  it("lit le prix en base, même si le navigateur en envoie un autre", async () => {
    const { id } = await variant("blazer-noir", "M");
    const placed = await order([{ variantId: id, quantity: 1, unitPriceCents: 100 }], { totalCents: 100 });
    expect(placed).toMatchObject({ subtotalCents: 189_000, shippingCents: 0, totalCents: 189_000 });
    expect(placed.token).toMatch(/^[\w-]{43}$/);
    expect((await variant("blazer-noir", "M")).stock).toBe(6);
  });

  it("refuse un stock insuffisant sans rien décompter du reste du panier", async () => {
    const plenty = await variant("robe-fluide-nacre", "M");
    const scarce = await variant("robe-fluide-nacre", "XL");
    const result = await placeOrder(
      db,
      input([
        { variantId: plenty.id, quantity: 2 },
        { variantId: scarce.id, quantity: 2 },
      ]),
    );
    expect(result).toEqual({
      ok: false,
      shortages: [{ variantId: scarce.id, name: "Robe Fluide Nacre", size: "XL", available: 1 }],
    });
    expect((await variant("robe-fluide-nacre", "M")).stock).toBe(plenty.stock);
    expect(await db.$count(orders)).toBe(0);
  });

  it("refuse une pièce masquée ou inconnue", async () => {
    const { id } = await variant("trench-taupe", "M");
    await db.update(products).set({ visible: false }).where(eq(products.slug, "trench-taupe"));
    const result = await placeOrder(
      db,
      input([
        { variantId: id, quantity: 1 },
        { variantId: 999_999, quantity: 1 },
      ]),
    );
    expect(result.ok).toBe(false);
    expect((await variant("trench-taupe", "M")).stock).toBe(4);
  });

  it("ne crée qu'une commande pour un double envoi simultané", async () => {
    const { id } = await variant("robe-du-soir-bordeaux", "XL"); // dernière pièce
    const same = input([{ variantId: id, quantity: 1 }]);
    const results = await Promise.all([placeOrder(db, same), placeOrder(db, same), placeOrder(db, same)]);
    expect(results.every((r) => r.ok)).toBe(true);
    expect(new Set(results.map((r) => r.ok && r.token)).size).toBe(1);
    expect(await db.$count(orders)).toBe(1);
    expect((await variant("robe-du-soir-bordeaux", "XL")).stock).toBe(0);
  });

  it("ne vend la dernière pièce qu'une fois à huit acheteurs simultanés", async () => {
    const { id } = await variant("robe-du-soir-bordeaux", "XL");
    const results = await Promise.all(
      Array.from({ length: 8 }, () => placeOrder(db, input([{ variantId: id, quantity: 1 }]))),
    );
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect((await variant("robe-du-soir-bordeaux", "XL")).stock).toBe(0);
  });

  it("résiste à des paniers croisés sans interblocage", async () => {
    const a = await variant("blazer-noir", "S");
    const b = await variant("trench-ivoire", "S");
    const line = (v: { id: number }) => ({ variantId: v.id, quantity: 1 });
    const results = await Promise.all([
      placeOrder(db, input([line(a), line(b)])),
      placeOrder(db, input([line(b), line(a)])),
    ]);
    expect(results.every((r) => r.ok)).toBe(true);
  });

  it("garde le nom et le prix d'achat quand le catalogue change", async () => {
    const { id } = await variant("blazer-noir", "M");
    const placed = await order([{ variantId: id, quantity: 1 }]);
    await db.update(products).set({ name: "Autre", priceCents: 1 }).where(eq(products.slug, "blazer-noir"));
    const [item] = await db.select().from(orderItems).where(eq(orderItems.orderId, placed.id));
    expect(item).toMatchObject({ productName: "Blazer Noir", unitPriceCents: 189_000 });
  });
});

describe("annulation", () => {
  it("rend le stock une seule fois, même demandée deux fois en même temps", async () => {
    const before = await variant("trench-ivoire", "M");
    const placed = await order([{ variantId: before.id, quantity: 2 }]);
    expect((await variant("trench-ivoire", "M")).stock).toBe(before.stock - 2);
    const results = await Promise.all([
      changeOrderStatus(db, placed.id, "annulee"),
      changeOrderStatus(db, placed.id, "annulee"),
    ]);
    expect(results.sort()).toEqual(["forbidden", "ok"]);
    expect(await changeOrderStatus(db, placed.id, "confirmee")).toBe("forbidden");
    expect((await variant("trench-ivoire", "M")).stock).toBe(before.stock);
  });

  it("n'autorise que les étapes prévues", async () => {
    const { id } = await variant("blazer-noir", "M");
    const placed = await order([{ variantId: id, quantity: 1 }]);
    expect(await changeOrderStatus(db, placed.id, "livree")).toBe("forbidden");
    expect(await changeOrderStatus(db, placed.id, "confirmee")).toBe("ok");
    expect(await changeOrderStatus(db, 999_999, "confirmee")).toBe("not-found");
  });
});

describe("suivi", () => {
  it("exige la référence et le téléphone, et ne montre pas l'adresse", async () => {
    const { id } = await variant("blazer-noir", "M");
    const placed = await order([{ variantId: id, quantity: 1 }]);
    expect(await trackOrder(db, placed.reference, "+212699999999")).toBeNull();
    expect(await trackOrder(db, "MK-22222222", placed.phone)).toBeNull();
    const tracked = await trackOrder(db, placed.reference, placed.phone);
    expect(tracked).toMatchObject({ status: "nouvelle", city: "Casablanca" });
    expect(JSON.stringify(tracked)).not.toMatch(/Démo|Test Client|612345678/);
  });
});

describe("remise à zéro quotidienne", () => {
  it("supprime les vieilles commandes et rend le stock une seule fois", async () => {
    const { id, stock } = await variant("blazer-noir", "M");
    const old = await order([{ variantId: id, quantity: 1 }]);
    const recent = await order([{ variantId: id, quantity: 2 }]);
    await db.update(orders).set({ createdAt: sql`now() - interval '8 days'` }).where(eq(orders.id, old.id));
    expect(await resetDemo(db)).toEqual({ deletedOrders: 1 });
    expect((await variant("blazer-noir", "M")).stock).toBe(stock);
    expect(await changeOrderStatus(db, recent.id, "annulee")).toBe("ok");
    expect((await variant("blazer-noir", "M")).stock).toBe(stock);
  });
});

describe("limite de tentatives", () => {
  it("bloque après le maximum, par action et par IP", async () => {
    const { max } = LIMITS.login;
    const results = await Promise.all(
      Array.from({ length: max + 2 }, () => consumeLimit(db, "login", "1.2.3.4")),
    );
    expect(results.filter(Boolean)).toHaveLength(max);
    expect(await consumeLimit(db, "login", "5.6.7.8")).toBe(true);
    expect(await consumeLimit(db, "order", "1.2.3.4")).toBe(true);
  });
});
