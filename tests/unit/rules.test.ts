import { describe, expect, it } from "vitest";

import { computeTotals, formatPrice } from "@/lib/money";
import { hashPassword, verifyPassword } from "@/lib/password";
import { formatPhone, normalizePhone } from "@/lib/phone";
import { createSessionToken, isValidSessionToken, SESSION_SECONDS } from "@/lib/session-token";
import { customerSchema, fieldErrors, placeOrderSchema } from "@/lib/validation";

const customer = {
  fullName: "Test Client",
  phone: "0612345678",
  city: "Casablanca",
  address: "12 rue de la Démo, Maârif",
};

describe("totaux et livraison", () => {
  it("additionne les lignes et ajoute 35 DH", () => {
    expect(computeTotals([{ unitPriceCents: 119_000, quantity: 1 }])).toEqual({
      subtotalCents: 119_000,
      shippingCents: 3_500,
      totalCents: 122_500,
      untilFreeShippingCents: 31_000,
    });
  });
  it("offre la livraison à partir de 1 500 DH pile, pas un centime avant", () => {
    expect(computeTotals([{ unitPriceCents: 149_999, quantity: 1 }]).shippingCents).toBe(3_500);
    expect(computeTotals([{ unitPriceCents: 150_000, quantity: 1 }]).shippingCents).toBe(0);
    expect(computeTotals([{ unitPriceCents: 75_000, quantity: 2 }])).toMatchObject({
      shippingCents: 0,
      untilFreeShippingCents: 0,
    });
  });
  it("ne facture pas de livraison pour un panier vide", () => {
    expect(computeTotals([]).totalCents).toBe(0);
  });
  it("affiche les prix à la française", () => {
    expect(formatPrice(189_000)).toBe("1\u00a0890\u00a0DH");
    expect(formatPrice(245_050)).toBe("2\u00a0450,50\u00a0DH");
  });
});

describe("téléphone", () => {
  it.each([
    ["0612345678", "+212612345678"],
    ["07 12 34 56 78", "+212712345678"],
    ["05.22.33.44.55", "+212522334455"],
    ["+212 6 12 34 56 78", "+212612345678"],
    ["+212 (0)6 12-34-56-78", "+212612345678"],
    ["00212612345678", "+212612345678"],
  ])("accepte %s", (input, expected) => expect(normalizePhone(input)).toBe(expected));
  it.each(["", "0812345678", "061234567", "06123456789", "+33612345678", "612345678", "06abc45678"])(
    "refuse « %s »",
    (input) => expect(normalizePhone(input)).toBeNull(),
  );
  it("se relit facilement", () => expect(formatPhone("+212612345678")).toBe("06 12 34 56 78"));
});

describe("validation", () => {
  it("place une erreur sur chaque champ fautif", () => {
    const result = customerSchema.safeParse({ fullName: "", phone: "12", city: "Paris", address: "" });
    expect(Object.keys(fieldErrors(result.error!)).sort()).toEqual(["address", "city", "fullName", "phone"]);
  });
  it("demande de préciser la ville quand on choisit « Autre »", () => {
    const result = customerSchema.safeParse({ ...customer, city: "Autre" });
    expect(fieldErrors(result.error!)).toHaveProperty("otherCity");
    expect(customerSchema.safeParse({ ...customer, city: "Autre", otherCity: "Tafraout" }).success).toBe(true);
  });
  it("écarte tout prix ou total envoyé par le navigateur", () => {
    const parsed = placeOrderSchema.parse({
      idempotencyKey: crypto.randomUUID(),
      customer,
      lines: [{ variantId: 1, quantity: 1, unitPriceCents: 1, price: 1 }],
      totalCents: 1,
    });
    expect(parsed).not.toHaveProperty("totalCents");
    expect(parsed.lines).toEqual([{ variantId: 1, quantity: 1 }]);
  });
  it("limite une commande à 10 pièces, toutes tailles confondues", () => {
    const order = (...quantities: number[]) => ({
      idempotencyKey: crypto.randomUUID(),
      customer,
      lines: quantities.map((quantity, index) => ({ variantId: index + 1, quantity })),
    });
    expect(placeOrderSchema.safeParse(order(8, 2)).success).toBe(true);
    const refused = placeOrderSchema.safeParse(order(8, 3));
    expect(fieldErrors(refused.error!)).toEqual({ lines: "10 pièces au maximum par commande." });
  });
  it.each([0, -1, 1.5, 9, Number.NaN])("refuse la quantité %s", (quantity) => {
    const input = { idempotencyKey: crypto.randomUUID(), customer, lines: [{ variantId: 1, quantity }] };
    expect(placeOrderSchema.safeParse(input).success).toBe(false);
  });
});

describe("session et mot de passe", () => {
  it("vérifie le mot de passe", async () => {
    const hash = await hashPassword("une phrase de passe");
    expect(hash).not.toContain("$");
    expect(await verifyPassword("une phrase de passe", hash)).toBe(true);
    expect(await verifyPassword("une autre phrase", hash)).toBe(false);
    expect(await verifyPassword("x", "")).toBe(false);
  });
  it("refuse un jeton modifié, expiré ou absent", () => {
    const token = createSessionToken();
    expect(isValidSessionToken(token)).toBe(true);
    expect(isValidSessionToken(undefined)).toBe(false);
    expect(isValidSessionToken(token, Date.now() + SESSION_SECONDS * 1000 + 1000)).toBe(false);
    const [, signature] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ exp: 9_999_999_999, v: "x" })).toString("base64url");
    expect(isValidSessionToken(`${forged}.${signature}`)).toBe(false);
  });
  it("ferme les sessions quand le mot de passe change", () => {
    const token = createSessionToken();
    const before = process.env.ADMIN_PASSWORD_HASH;
    process.env.ADMIN_PASSWORD_HASH = "scrypt:autre";
    expect(isValidSessionToken(token)).toBe(false);
    process.env.ADMIN_PASSWORD_HASH = before;
  });
});
