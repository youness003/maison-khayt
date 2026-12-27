import { randomInt } from "node:crypto";

import { test as base, expect, type Page } from "@playwright/test";
import { and, eq } from "drizzle-orm";

import type { Db } from "../../src/db";
import { orders, products, variants, type Size } from "../../src/db/schema";
import { placeOrder } from "../../src/lib/orders";
import { placeOrderSchema } from "../../src/lib/validation";
import { openTestDb } from "../test-db";

export const PORT = 3100;
/** Valeurs réservées aux tests : elles n'ouvrent rien d'autre que le serveur local de test. */
export const ADMIN = { email: "admin@test.local", password: "phrase-de-test-locale" };
export const CRON_SECRET = "secret-cron-de-test";

export const customer = {
  name: "Client de Test",
  phone: "0612345678",
  address: "12 rue de la Démonstration, Maârif",
};

const randomIp = () => `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`;

export const test = base.extend<{ problems: string[] }, { db: Db }>({
  db: [
    async ({}, use) => {
      const { db, pool } = openTestDb("E2E_DATABASE_URL");
      await use(db);
      await pool.end();
    },
    { scope: "worker" },
  ],
  // Une adresse par test : la limite de tentatives d'un test ne gêne pas les autres.
  // (Sur Vercel, la plateforme écrase cet en-tête.)
  extraHTTPHeaders: async ({}, provide) => provide({ "x-real-ip": randomIp() }),
  problems: [
    async ({ page }, use) => {
      const problems: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error") problems.push(message.text());
      });
      page.on("pageerror", (error) => problems.push(error.message));
      await use(problems);
    },
    { auto: true },
  ],
});
export { expect };

export async function variantOf(db: Db, slug: string, size: Size) {
  const [row] = await db
    .select({ id: variants.id, stock: variants.stock })
    .from(variants)
    .innerJoin(products, eq(products.id, variants.productId))
    .where(and(eq(products.slug, slug), eq(variants.size, size)));
  return row;
}

export async function createOrder(db: Db, variantId: number) {
  const result = await placeOrder(
    db,
    placeOrderSchema.parse({
      idempotencyKey: crypto.randomUUID(),
      customer: { fullName: customer.name, phone: customer.phone, city: "Rabat", address: customer.address },
      lines: [{ variantId, quantity: 1 }],
    }),
  );
  if (!result.ok) throw new Error("commande de test refusée");
  const [order] = await db.select().from(orders).where(eq(orders.reference, result.reference));
  return order;
}

export async function openRail(page: Page) {
  await page.goto("/");
  await expect(page.locator(".rail-stage")).not.toHaveAttribute("data-loading", /.*/);
}

export async function putInCart(page: Page, variantId: number, quantity = 1) {
  await page.addInitScript(
    ([id, q]) => localStorage.setItem("khayt.panier", JSON.stringify([{ variantId: id, quantity: q }])),
    [variantId, quantity],
  );
}

export async function fillCheckout(page: Page, phone = customer.phone) {
  await page.getByLabel("Nom complet").fill(customer.name);
  await page.getByLabel("Téléphone").fill(phone);
  await page.getByRole("combobox", { name: "Ville" }).fill("casa");
  await page.getByRole("option", { name: "Casablanca" }).click();
  await page.getByLabel("Adresse").fill(customer.address);
}

export async function login(page: Page) {
  await page.goto("/admin/connexion");
  await page.getByLabel("E-mail").fill(ADMIN.email);
  await page.getByLabel("Mot de passe").fill(ADMIN.password);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByRole("heading", { name: "Aperçu" })).toBeVisible();
}
