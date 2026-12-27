"use server";

import { createHash, timingSafeEqual } from "node:crypto";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getDb } from "@/db";
import { ORDER_STATUSES, products, variants } from "@/db/schema";
import { closeSession, openSession, requireAdmin } from "@/lib/auth";
import { changeOrderStatus } from "@/lib/orders";
import { verifyPassword } from "@/lib/password";
import { consumeLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";
import { fieldErrors } from "@/lib/validation";

export type FormState = { ok?: string; error?: string; fields?: Record<string, string> };

const digest = (value: string) => createHash("sha256").update(value).digest();
const id = z.coerce.number().int().positive().max(2_147_483_647);

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z
    .object({ email: z.string().trim().toLowerCase().min(1).max(200), password: z.string().min(1).max(200) })
    .safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { error: "Saisissez votre e-mail et votre mot de passe." };

  const email = process.env.ADMIN_EMAIL;
  const hash = process.env.ADMIN_PASSWORD_HASH;
  if (!email || !hash) return { error: "Le compte administrateur n’est pas configuré." };
  if (!(await consumeLimit(getDb(), "login", await clientIp()))) {
    return { error: "Trop d’essais. Réessayez dans un quart d’heure." };
  }
  // Les deux vérifications ont toujours lieu : la durée de réponse n’indique pas laquelle échoue.
  const passwordOk = await verifyPassword(parsed.data.password, hash);
  const emailOk = timingSafeEqual(digest(parsed.data.email), digest(email.trim().toLowerCase()));
  if (!passwordOk || !emailOk) return { error: "E-mail ou mot de passe incorrect." };

  await openSession();
  redirect("/admin");
}

export async function logoutAction() {
  await requireAdmin();
  await closeSession();
  redirect("/admin/connexion");
}

export async function changeStatusAction(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = z
    .object({ orderId: id, status: z.enum(ORDER_STATUSES) })
    .safeParse({ orderId: form.get("orderId"), status: form.get("status") });
  if (!parsed.success) return { error: "Demande non reconnue." };
  const result = await changeOrderStatus(getDb(), parsed.data.orderId, parsed.data.status);
  revalidatePath("/", "layout");
  if (result === "ok") {
    return {
      ok: parsed.data.status === "annulee" ? "Commande annulée, pièces remises en stock." : "Statut mis à jour.",
    };
  }
  return {
    error:
      result === "not-found"
        ? "Cette commande n’existe plus."
        : "Ce changement n’est plus possible : le statut a été modifié entre-temps.",
  };
}

const productSchema = z.object({
  productId: id,
  name: z.string().trim().min(2, "Le nom est trop court.").max(80, "80 caractères au maximum."),
  description: z
    .string()
    .trim()
    .min(20, "La description est trop courte.")
    .max(800, "800 caractères au maximum."),
  price: z
    .string()
    .trim()
    .regex(/^[\d\s\u00a0\u202f]+([.,]\d{1,2})?$/, "Prix non reconnu. Exemple : 1890 ou 1890,50.")
    .transform((value) => Math.round(Number(value.replace(/\s/g, "").replace(",", ".")) * 100))
    .refine((cents) => cents >= 100 && cents <= 10_000_000, "Le prix doit être compris entre 1 et 100 000 DH."),
  visible: z.boolean(),
});

const stockSchema = z.object({
  variantId: id,
  stock: z.coerce.number("Nombre attendu.").int("Nombre entier attendu.").min(0, "0 au minimum.").max(999, "999 au maximum."),
  previous: z.coerce.number().int(),
});

class StockConflict extends Error {}

export async function updateProductAction(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const product = productSchema.safeParse({
    productId: form.get("productId"),
    name: form.get("name"),
    description: form.get("description"),
    price: form.get("price"),
    visible: form.get("visible") === "on",
  });
  const fields = product.success ? {} : fieldErrors(product.error);
  const stocks = form.getAll("variantId").slice(0, 10).map((variantId) => {
    const raw = form.get(`stock-${variantId}`);
    const parsed = stockSchema.safeParse({
      variantId,
      stock: raw === "" ? undefined : raw,
      previous: form.get(`previous-${variantId}`),
    });
    if (!parsed.success) fields[`stock-${variantId}`] = parsed.error.issues[0].message;
    return parsed.data;
  });
  if (!product.success || Object.keys(fields).length > 0) {
    return { error: "Corrigez les champs signalés.", fields };
  }

  const { productId, price, ...rest } = product.data;
  try {
    await getDb().transaction(async (tx) => {
      const [updated] = await tx
        .update(products)
        .set({ ...rest, priceCents: price })
        .where(eq(products.id, productId))
        .returning({ id: products.id });
      if (!updated) throw new StockConflict();
      for (const line of stocks) {
        if (!line || line.stock === line.previous) continue;
        // N’écrase pas une vente faite pendant que la page était ouverte.
        const [row] = await tx
          .update(variants)
          .set({ stock: line.stock })
          .where(
            and(
              eq(variants.id, line.variantId),
              eq(variants.productId, productId),
              eq(variants.stock, line.previous),
            ),
          )
          .returning({ id: variants.id });
        if (!row) throw new StockConflict();
      }
    });
  } catch (error) {
    if (!(error instanceof StockConflict)) throw error;
    revalidatePath("/admin", "layout");
    return { error: "Le stock a changé entre-temps. Rechargez la page, puis recommencez : rien n’a été enregistré." };
  }
  revalidatePath("/", "layout");
  return { ok: "Produit enregistré." };
}
