import { expect, openRail, test } from "./fixtures";

test("vingt cintres ouverts et fermés à toute vitesse : l'image est toujours là", async ({ page, problems }) => {
  await openRail(page);
  const hits = page.locator(".rail-hit");
  await expect(hits).toHaveCount(20);
  for (let i = 0; i < 20; i++) {
    const slug = await hits.nth(i).getAttribute("data-product");
    await hits.nth(i).evaluate((button: HTMLElement) => button.click());
    await expect(page.locator(".qv")).toHaveAttribute("data-open", "true");
    const face = page.locator('.qv-img .face[data-shown="true"]');
    await expect(face, `cintre ${i + 1} (${slug})`).toBeVisible();
    await expect(face).toHaveCSS("opacity", "1");
    expect(await face.evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThan(100);
    // On ferme sans attendre la fin du vol, et on enchaîne aussitôt.
    await page.keyboard.press("Escape");
    await expect(page.locator(".qv")).toHaveAttribute("data-open", "false");
  }
  // Tout est rentré : aucun cintre n'est resté caché.
  await expect(page.locator(".qv-flight")).toBeHidden();
  const hidden = await page.locator(".drop").evaluateAll(
    (pieces) => pieces.filter((el) => (el as HTMLElement).style.visibility === "hidden").length,
  );
  expect(hidden).toBe(0);
  expect(problems).toEqual([]);
});

test("la page défile normalement et entraîne la tringle", async ({ page }) => {
  await openRail(page);
  const x = () => page.locator(".g").first().evaluate((el) => el.getBoundingClientRect().left);
  const start = await x();
  await page.mouse.move(700, 500);
  await page.mouse.wheel(0, 400);
  await expect.poll(x).toBeLessThan(start - 350);
  // Un geste horizontal fait avancer la page de la même façon.
  const y = await page.evaluate(() => window.scrollY);
  await page.mouse.wheel(200, 0);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(y + 100);
  // Au bout de la tringle, la page continue vers la suite.
  await page.mouse.wheel(0, 1000);
  await expect(page.getByRole("heading", { name: "Quatre pièces pour commencer" })).toBeInViewport();
});

test("glisser déplace la tringle sans ouvrir de pièce", async ({ page }) => {
  await openRail(page);
  await page.mouse.move(900, 550);
  await page.mouse.down();
  await page.mouse.move(600, 555, { steps: 12 });
  await page.mouse.up();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300);
  await expect(page.locator(".qv")).toHaveAttribute("data-open", "false");
});

test("tout se fait au clavier", async ({ page }) => {
  await openRail(page);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Passer à la collection" })).toBeFocused();
  // Huit pièces annoncées pour vingt cintres.
  await expect(page.locator(".rail-hit:not([aria-hidden])")).toHaveCount(8);

  const last = page.locator('.rail-hit[data-product="robe-du-soir-bordeaux"]:not([aria-hidden])');
  while (!(await last.evaluate((el) => el === document.activeElement))) await page.keyboard.press("Tab");
  await expect(page.locator(".g.hov")).toHaveCount(1);
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Robe du Soir Bordeaux" });
  await expect(dialog).toBeVisible();
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press("Tab");
    expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(last).toBeFocused();

  const before = await page.evaluate(() => window.scrollY);
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before + 50);

  await page.getByRole("button", { name: /^Panier/ }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Panier" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /^Panier/ })).toBeFocused();
});

test("fermer un cintre répété ne fait pas courir la tringle", async ({ page }) => {
  await openRail(page);
  await page.mouse.wheel(0, 700);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(700);
  const repeat = page.locator('.rail-hit[data-product="blazer-noir"][aria-hidden]').last();
  await repeat.evaluate((button: HTMLElement) => button.click());
  await expect(page.locator(".qv")).toHaveAttribute("data-open", "true");
  await page.keyboard.press("Escape");
  await expect(page.locator('.rail-hit[data-product="blazer-noir"]:not([aria-hidden])')).toBeFocused();
  await page.waitForTimeout(700);
  expect(await page.evaluate(() => window.scrollY)).toBe(700);
});

test("la vue rapide bloque le défilement sans décaler la page", async ({ page }) => {
  await openRail(page);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(300);
  await page.locator(".rail-hit").nth(6).evaluate((button: HTMLElement) => button.click());
  await expect(page.locator(".qv")).toHaveAttribute("data-open", "true");
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.scrollY)).toBe(300);
});

test.describe("mouvement réduit", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("tout s'affiche et s'ajoute sans animation", async ({ page }) => {
    await openRail(page);
    await page.locator('.rail-hit[data-product="trench-ivoire"]').first().click();
    await page.getByRole("dialog", { name: "Trench Ivoire" }).getByRole("button", { name: "Ajouter au panier" }).click();
    await expect(page.locator("[data-badge]")).toHaveText("1", { timeout: 800 });
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length)).toBe(0);
  });
});

test.describe("tactile", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test("premier toucher : la pièce se tourne ; second : elle s'ouvre", async ({ page }) => {
    await openRail(page);
    await expect(page.getByText("Touchez une pièce · touchez encore pour l’ouvrir")).toBeVisible();
    const piece = page.locator('.rail-hit[data-product="trench-ivoire"]').first();
    await piece.tap();
    await expect(page.locator(".g.hov")).toHaveCount(1);
    await expect(page.locator(".qv")).toHaveAttribute("data-open", "false");
    await piece.tap();
    await expect(page.getByRole("dialog", { name: "Trench Ivoire" })).toBeVisible();
  });
});
