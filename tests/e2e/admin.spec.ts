import { eq } from "drizzle-orm";

import { orders, products } from "../../src/db/schema";
import { createOrder, CRON_SECRET, expect, login, test, variantOf } from "./fixtures";

test("connexion, annulation d'une commande et stock rendu en boutique", async ({ page, db, problems }) => {
  const last = await variantOf(db, "robe-du-soir-bordeaux", "XL");
  expect(last.stock).toBe(1);
  const order = await createOrder(db, last.id);

  await page.goto("/produit/robe-du-soir-bordeaux");
  await expect(page.getByRole("radio", { name: "XL (épuisée)" })).toBeDisabled();

  await login(page);
  await page.getByRole("link", { name: "Commandes", exact: true }).first().click();
  await page.getByLabel("Référence, nom, ville ou téléphone").fill(order.reference);
  await page.getByRole("button", { name: "Filtrer" }).click();
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.getByRole("link", { name: order.reference }).click();
  await page.getByRole("button", { name: "Confirmer la commande" }).click();
  await expect(page.getByText("Confirmée", { exact: true })).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Annuler la commande" }).click();
  await expect(page.getByText("Annulée", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Annuler la commande" })).toHaveCount(0);

  await page.goto("/produit/robe-du-soir-bordeaux");
  await expect(page.getByRole("radio", { name: "XL", exact: true })).toBeEnabled();
  expect((await variantOf(db, "robe-du-soir-bordeaux", "XL")).stock).toBe(1);
  expect(problems).toEqual([]);
});

test("modifier un produit se voit en boutique", async ({ page, db }) => {
  const [product] = await db.select().from(products).where(eq(products.slug, "trench-taupe"));
  await login(page);
  await page.goto(`/admin/produits/${product.id}`);
  await page.getByLabel("Prix, en dirhams").fill("abc");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText(/Prix non reconnu/)).toBeVisible();
  await page.getByLabel("Prix, en dirhams").fill("2 450,50");
  await page.getByLabel("XL", { exact: true }).fill("0");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("Produit enregistré.")).toBeVisible();
  await page.goto("/produit/trench-taupe");
  await expect(page.getByText(/2.450,50.DH/)).toBeVisible();
  await expect(page.getByRole("radio", { name: "XL (épuisée)" })).toBeDisabled();
});

test("sans session, aucune page d'administration ne s'ouvre", async ({ page, request }) => {
  for (const path of ["/admin", "/admin/commandes", "/admin/commandes/1", "/admin/produits", "/admin/produits/1"]) {
    await page.goto(path);
    await expect(page).toHaveURL("/admin/connexion");
    const raw = await request.get(path, {
      maxRedirects: 0,
      headers: { cookie: "__Host-khayt-admin=eyJleHAiOjk5OTk5OTk5OTl9.AAAA" },
    });
    expect(await raw.text()).not.toMatch(/Stock bas|MK-[A-Z0-9]{8}/);
  }
});

test("sans session, les actions d'administration sont refusées", async ({ page, db, playwright, baseURL }) => {
  const variant = await variantOf(db, "blazer-noir", "S");
  const order = await createOrder(db, variant.id);
  const [product] = await db.select().from(products).where(eq(products.slug, "blazer-noir"));
  await login(page);

  /** Intercepte la vraie requête de l'administrateur, pour la rejouer sans son cookie. */
  const capture = async (trigger: () => Promise<void>) => {
    const caught = new Promise<{ url: string; headers: Record<string, string>; body: Buffer }>((resolve) => {
      void page.route("**/admin/**", async (route) => {
        const req = route.request();
        if (req.method() !== "POST") return route.continue();
        resolve({ url: req.url(), headers: await req.allHeaders(), body: req.postDataBuffer()! });
        await route.abort();
      });
    });
    await trigger();
    const result = await caught;
    await page.unroute("**/admin/**");
    return result;
  };

  await page.goto(`/admin/commandes/${order.id}`);
  const status = await capture(() => page.getByRole("button", { name: "Confirmer la commande" }).click());
  await page.goto(`/admin/produits/${product.id}`);
  await page.getByLabel("Nom", { exact: true }).fill("Piraté");
  const edit = await capture(() => page.getByRole("button", { name: "Enregistrer" }).click());

  const replay = async (captured: typeof status, cookie?: string) => {
    const keep = ["content-type", "next-action", "next-router-state-tree", "accept", "origin"];
    const headers = Object.fromEntries(keep.flatMap((k) => (captured.headers[k] ? [[k, captured.headers[k]]] : [])));
    const anonymous = await playwright.request.newContext({ baseURL });
    const response = await anonymous.post(captured.url, {
      headers: cookie ? { ...headers, cookie } : headers,
      data: captured.body,
      maxRedirects: 0,
    });
    await anonymous.dispose();
    return response;
  };

  await replay(status);
  await replay(edit);
  let [now] = await db.select().from(orders).where(eq(orders.id, order.id));
  expect(now.status).toBe("nouvelle");
  const [same] = await db.select().from(products).where(eq(products.id, product.id));
  expect(same.name).toBe("Blazer Noir");

  // Contre-épreuve : la même requête, avec le cookie, fonctionne bien.
  await replay(status, status.headers.cookie);
  [now] = await db.select().from(orders).where(eq(orders.id, order.id));
  expect(now.status).toBe("confirmee");
});

test("les essais de connexion sont limités", async ({ page }) => {
  await page.goto("/admin/connexion");
  await page.getByLabel("E-mail").fill("inconnu@test.local");
  for (let i = 0; i < 5; i++) {
    await page.getByLabel("Mot de passe").fill(`mauvais-${i}`);
    const answered = page.waitForResponse((r) => r.request().method() === "POST");
    await page.getByRole("button", { name: "Se connecter" }).click();
    await answered;
    await expect(page.getByText("E-mail ou mot de passe incorrect.")).toBeVisible();
  }
  await page.getByLabel("Mot de passe").fill("encore");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByText("Trop d’essais. Réessayez dans un quart d’heure.")).toBeVisible();
});

test("la remise à zéro exige le secret", async ({ request }) => {
  expect((await request.get("/api/cron/reset")).status()).toBe(401);
  const wrong = await request.get("/api/cron/reset", { headers: { authorization: `Bearer ${CRON_SECRET}x` } });
  expect(wrong.status()).toBe(401);
});
