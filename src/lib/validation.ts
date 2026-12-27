import { z } from "zod";

import { CITIES, OTHER_CITY } from "./cities";
import { normalizePhone } from "./phone";

export const MAX_QUANTITY = 8;
/** Toutes tailles confondues : une seule commande ne peut pas vider la boutique. */
export const MAX_PIECES = 10;

export const cartLineSchema = z.object({
  variantId: z.number().int().positive().max(2_147_483_647),
  quantity: z.number().int().min(1).max(MAX_QUANTITY),
});

const phone = z
  .string({ error: "Indiquez votre numéro de téléphone." })
  .trim()
  .max(30, "Ce numéro est trop long.")
  .transform((value, ctx) => {
    const normalized = normalizePhone(value);
    if (!normalized) {
      ctx.addIssue({
        code: "custom",
        message: value
          ? "Numéro non reconnu. Exemples : 06 12 34 56 78 ou +212 6 12 34 56 78."
          : "Indiquez votre numéro de téléphone.",
      });
      return z.NEVER;
    }
    return normalized;
  });

/** Champs saisis par le client. Utilisé dans le navigateur ET sur le serveur. */
export const customerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(3, "Indiquez votre prénom et votre nom.")
      .max(80, "80 caractères au maximum."),
    phone,
    city: z
      .string()
      .trim()
      .refine(
        (city) => city === OTHER_CITY || (CITIES as readonly string[]).includes(city),
        "Choisissez une ville dans la liste, ou « Autre ».",
      ),
    otherCity: z.string().trim().max(60, "60 caractères au maximum.").default(""),
    address: z
      .string()
      .trim()
      .min(8, "Indiquez une adresse complète : rue, numéro, quartier.")
      .max(200, "200 caractères au maximum."),
    note: z.string().trim().max(300, "300 caractères au maximum.").default(""),
  })
  .refine((v) => v.city !== OTHER_CITY || v.otherCity.length >= 2, {
    path: ["otherCity"],
    message: "Précisez votre ville.",
  });

export type CustomerInput = z.input<typeof customerSchema>;
export type CustomerField = keyof CustomerInput;

/** Un prix envoyé par le navigateur n’a pas de place ici : Zod l’écarte. */
export const placeOrderSchema = z.object({
  idempotencyKey: z.uuid(),
  customer: customerSchema,
  lines: z
    .array(cartLineSchema)
    .min(1, "Votre panier est vide.")
    .max(40)
    .refine(
      (lines) => new Set(lines.map((l) => l.variantId)).size === lines.length,
      "Une même pièce apparaît deux fois.",
    )
    .refine(
      (lines) => lines.reduce((sum, l) => sum + l.quantity, 0) <= MAX_PIECES,
      `${MAX_PIECES} pièces au maximum par commande.`,
    ),
});

export type PlaceOrderInput = z.output<typeof placeOrderSchema>;

export const trackingSchema = z.object({
  reference: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^MK-[A-Z0-9]{8}$/, "La référence ressemble à MK-7F3K9QXA."),
  phone,
});

/** Première erreur de chaque champ, prête à afficher à côté de lui. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.map(String).join(".") || "form";
    result[key] ??= issue.message;
  }
  return result;
}
