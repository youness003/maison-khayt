import { customer, expect, fillCheckout, openRail, putInCart, test, variantOf } from "./fixtures";

test("du rail au suivi de la commande", async ({ page, problems }) => {
  await openRail(page);
  await expect(page.locator("[data-badge]")).toHaveCount(0);

  await page.locator('.rail-hit[data-product="robe-fluide-champagne"]').first().click();
  const quickView = page.getByRole("dialog", { name: "Robe Fluide Champagne" });
  await expect(quickView).toBeVisible();
  await expect(quickView.getByText("5 / 8")).toBeVisible();
  await quickView.getByText("M", { exact: true }).click();
  await quickView.getByRole("button", { name: "Ajouter au panier" }).click();

  await expect(page.locator("[data-badge]")).toHaveText("1");
  const drawer = page.getByRole("dialog", { name: "Panier" });
  await expect(drawer).toBeHidden();
  await page.getByRole("button", { name: /^Panier/ }).click();
  await expect(drawer.getByText("Taille M")).toBeVisible();
  await expect(drawer.getByText(/Plus que 210.DH/)).toBeVisible();
  await drawer.getByRole("link", { name: "Commander" }).click();

  await expect(page).toHaveURL("/commande");
  await expect(page.getByText("Paiement à la livraison", { exact: true })).toBeVisible();
  await expect(page.getByText(/aucune commande ne sera livrée/)).toBeVisible();
  await fillCheckout(page, "+212 6 12 34 56 78");
  await page.getByRole("button", { name: "Confirmer la commande" }).click();

  await expect(page).toHaveURL(/\/commande\/merci\/[\w-]{43}$/);
  await expect(page.getByText(/1.325.DH/)).toBeVisible();
  const reference = (await page.getByTestId("reference").textContent())!;
  expect(reference).toMatch(/^MK-[A-Z0-9]{8}$/);
  await expect(page.locator("[data-badge]")).toHaveCount(0);

  await page.getByRole("main").getByRole("link", { name: "Suivre ma commande" }).click();
  await expect(page.getByLabel("Référence de la commande")).toHaveValue(reference);
  await page.getByLabel("Téléphone donné à la commande").fill("0699999999");
  await page.getByRole("button", { name: "Suivre la commande" }).click();
  const refused = page.getByText(/Aucune commande ne correspond/);
  await expect(refused).toBeVisible();
  await page.getByLabel("Téléphone donné à la commande").fill(customer.phone);
  await page.getByRole("button", { name: "Suivre la commande" }).click();
  await expect(page.getByRole("heading", { name: `${reference} : nouvelle` })).toBeVisible();
  await expect(page.getByText(customer.address)).toHaveCount(0);
  expect(problems).toEqual([]);
});

test("filtres de la boutique, fiche produit, ajout au panier", async ({ page, problems }) => {
  await page.goto("/boutique");
  await expect(page.locator("article")).toHaveCount(8);
  await page.getByRole("radio", { name: "Robes" }).check();
  await expect(page).toHaveURL(/categorie=Robes/);
  await expect(page.locator("article")).toHaveCount(4);
  await page.getByRole("checkbox", { name: "Bordeaux" }).check();
  await expect(page.locator("article")).toHaveCount(2);
  await page.getByLabel("Trier").selectOption("prix-decroissant");
  await expect(page.locator("article h2").first()).toHaveText("Robe du Soir Bordeaux");
  // Épuisée en S : le filtre de taille ne garde que l'autre.
  await page.getByRole("checkbox", { name: "S", exact: true }).check({ force: true });
  await expect(page.locator("article")).toHaveCount(1);
  await page.goBack();
  await expect(page.locator("article")).toHaveCount(2);
  await page.reload();
  await expect(page.getByRole("checkbox", { name: "Bordeaux" })).toBeChecked();

  await page.getByRole("link", { name: "Robe du Soir Bordeaux" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Robe du Soir Bordeaux");
  await expect(page.getByRole("radio", { name: "S (épuisée)" })).toBeDisabled();
  await expect(page.getByRole("radio", { name: "M", exact: true })).toBeChecked();
  await page.getByRole("button", { name: "Dos" }).click();
  await expect(page.getByRole("img", { name: "Robe du Soir Bordeaux, vue de dos" }).first()).toBeVisible();
  await page.getByRole("button", { name: "Ajouter au panier" }).click();
  await expect(page.locator("[data-badge]")).toHaveText("1");
  await page.getByRole("button", { name: /^Panier/ }).click();
  await expect(page.getByRole("dialog", { name: "Panier" }).getByText("La livraison est offerte")).toBeVisible();
  expect(problems).toEqual([]);
});

test("la boutique explique quand aucun produit ne correspond", async ({ page }) => {
  await page.goto("/boutique?categorie=Tailleur&couleur=Bordeaux&prix=inconnu");
  await expect(page.getByRole("heading", { name: "Aucune pièce ne correspond" })).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "Effacer les filtres" }).click();
  await expect(page.locator("article")).toHaveCount(8);
});

test("la recherche trouve une pièce sans accent ni majuscule", async ({ page }) => {
  await openRail(page);
  await page.getByRole("button", { name: "Rechercher une pièce" }).click();
  await page.keyboard.type("trenchs taupe");
  const dialog = page.getByRole("dialog", { name: "Rechercher une pièce" });
  await expect(dialog.getByText("1 pièce", { exact: true })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/boutique?q=trenchs%20taupe");
  await expect(page.locator("article")).toHaveCount(1);
});

test("deux commandes simultanées pour la dernière pièce : une seule passe", async ({ browser, db }) => {
  const last = await variantOf(db, "robe-fluide-nacre", "XL");
  expect(last.stock).toBe(1);
  const buyers = await Promise.all(
    ["10.9.9.1", "10.9.9.2"].map(async (ip) => {
      const context = await browser.newContext({ extraHTTPHeaders: { "x-real-ip": ip } });
      const page = await context.newPage();
      await putInCart(page, last.id);
      await page.goto("/commande");
      await fillCheckout(page);
      return page;
    }),
  );
  await Promise.all(buyers.map((page) => page.getByRole("button", { name: "Confirmer la commande" }).click()));
  const refusal = /Robe Fluide Nacre, taille XL : cette pièce vient d’être épuisée/;
  const results = await Promise.all(
    buyers.map((page) =>
      Promise.race([
        page.waitForURL(/\/merci\//).then(() => "acceptée"),
        page.getByText(refusal).waitFor().then(() => "refusée"),
      ]),
    ),
  );
  expect(results.sort()).toEqual(["acceptée", "refusée"]);
  expect((await variantOf(db, "robe-fluide-nacre", "XL")).stock).toBe(0);
  await Promise.all(buyers.map((page) => page.context().close()));
});

test("au-delà de 10 pièces, le panier demande d'en retirer", async ({ page, db }) => {
  const [m, l] = [await variantOf(db, "robe-fluide-nacre", "M"), await variantOf(db, "robe-fluide-nacre", "L")];
  await page.addInitScript(
    (lines) => localStorage.setItem("khayt.panier", JSON.stringify(lines)),
    [{ variantId: m.id, quantity: 7 }, { variantId: l.id, quantity: 4 }],
  );
  await page.goto("/commande");
  await expect(page.getByText("Une commande contient 10 pièces au maximum. Retirez-en 1 pour continuer.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Ajustez votre panier pour commander" })).toBeDisabled();
  await page.getByRole("button", { name: "Retirer une pièce" }).first().click();
  await expect(page.getByRole("button", { name: "Confirmer la commande" })).toBeEnabled();
});

test("un double clic ne crée qu'une commande", async ({ page, db }) => {
  const before = await variantOf(db, "blazer-taupe", "M");
  await putInCart(page, before.id);
  await page.goto("/commande");
  await fillCheckout(page);
  await page.getByRole("button", { name: "Confirmer la commande" }).dblclick();
  await expect(page).toHaveURL(/\/merci\//);
  expect((await variantOf(db, "blazer-taupe", "M")).stock).toBe(before.stock - 1);
});

test("les erreurs de saisie restent à côté de leur champ", async ({ page, db }) => {
  await putInCart(page, (await variantOf(db, "trench-taupe", "M")).id);
  await page.goto("/commande");
  await page.getByLabel("Nom complet").fill("Client de Test");
  await page.getByLabel("Téléphone").fill("0812345678");
  await page.getByRole("button", { name: "Confirmer la commande" }).click();
  const phone = page.getByLabel("Téléphone");
  await expect(phone).toBeFocused();
  await expect(phone).toHaveAttribute("aria-invalid", "true");
  await expect(phone).toHaveAccessibleDescription(/Numéro non reconnu/);
  await expect(page.getByLabel("Nom complet")).toHaveValue("Client de Test");
  await expect(page.getByText("Choisissez une ville dans la liste")).toBeVisible();
});

test("un jeton de confirmation inconnu donne une page 404", async ({ request }) => {
  expect((await request.get(`/commande/merci/${"a".repeat(43)}`)).status()).toBe(404);
  expect((await request.get("/commande/merci/1")).status()).toBe(404);
  expect((await request.get("/produit/inconnu")).status()).toBe(404);
});
