import AxeBuilder from "@axe-core/playwright";

import { products } from "../../src/db/schema";
import { createOrder, expect, login, putInCart, test, variantOf } from "./fixtures";

const PAGES = [
  "/",
  "/boutique",
  "/produit/trench-ivoire",
  "/commande",
  "/suivi",
  "/la-maison",
  "/contact",
  "/livraison-retours",
  "/confidentialite",
  "/admin/connexion",
  "/adresse/inconnue",
];
const SIZES = [
  [375, 667],
  [390, 844],
  [768, 1024],
  [844, 390],
  [1440, 900],
  [1920, 1080],
] as const;

for (const [width, height] of SIZES) {
  test(`aucun défilement latéral en ${width} × ${height}`, async ({ page, db }) => {
    await page.setViewportSize({ width, height });
    await putInCart(page, (await variantOf(db, "robe-du-soir-bordeaux", "M")).id);
    for (const path of PAGES) {
      await page.goto(path);
      const size = await page.evaluate(() => {
        window.scrollTo(500, 0);
        return { scrollX: window.scrollX, width: document.documentElement.scrollWidth, inner: window.innerWidth };
      });
      expect(size, path).toEqual({ scrollX: 0, width, inner: width });
    }
  });
}

for (const path of PAGES) {
  test(`accessibilité WCAG AA de ${path}`, async ({ page, db }) => {
    await putInCart(page, (await variantOf(db, "robe-du-soir-bordeaux", "M")).id);
    await page.goto(path);
    if (path === "/") {
      await expect(page.locator(".rail-stage")).not.toHaveAttribute("data-loading", /.*/);
      await page.waitForTimeout(2600);
    }
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(violations.map((v) => `${v.id} : ${v.nodes.map((n) => n.target).join(" | ")}`)).toEqual([]);
  });
}

test("administration : ni défilement latéral, ni défaut d'accessibilité", async ({ page, db }) => {
  const order = await createOrder(db, (await variantOf(db, "blazer-noir", "L")).id);
  const [product] = await db.select().from(products).limit(1);
  await login(page);
  const pages = [
    ["/admin", "Aperçu"],
    ["/admin/commandes", "Commandes"],
    [`/admin/commandes/${order.id}`, order.reference],
    ["/admin/produits", "Produits"],
    [`/admin/produits/${product.id}`, product.name],
  ];
  for (const [path, title] of pages) {
    await page.goto(path);
    // Le squelette de chargement ne compte pas : on attend la vraie page.
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${path} ${width}`).toBe(width);
    }
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(violations.map((v) => `${v.id} : ${v.nodes.map((n) => n.target).join(" | ")}`), path).toEqual([]);
  }
});

test("en-têtes de sécurité, robots et plan du site", async ({ request }) => {
  const home = await request.get("/");
  const csp = home.headers()["content-security-policy"];
  expect(csp).toContain("img-src 'self' data: https://images.higgs.ai");
  expect(csp).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic'(;|$)/);
  expect(home.headers()).toMatchObject({ "x-content-type-options": "nosniff", "x-frame-options": "DENY" });
  expect(home.headers()["x-powered-by"]).toBeUndefined();
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /admin");
  expect(robots).toContain("Disallow: /commande");
  expect(await (await request.get("/sitemap.xml")).text()).toContain("/produit/blazer-noir");
  const product = await (await request.get("/produit/blazer-noir")).text();
  expect(product).toContain('"priceCurrency":"MAD"');
  expect(product).not.toMatch(/aggregateRating|"review"/);
});
