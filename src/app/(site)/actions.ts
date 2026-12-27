"use server";

import { getDb } from "@/db";
import { placeOrder, trackOrder, type Shortage } from "@/lib/orders";
import { consumeLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";
import { fieldErrors, placeOrderSchema, trackingSchema } from "@/lib/validation";

const UNEXPECTED = "Un problème est survenu de notre côté. Réessayez dans un instant.";

/** Trace technique seulement : jamais de nom, de téléphone ni d’adresse dans les journaux. */
function logFailure(action: string, error: unknown) {
  const code = (error as { code?: unknown } | null)?.code;
  console.error(`[${action}] échec`, error instanceof Error ? error.name : "inconnu", code ?? "");
}

export type OrderResponse =
  | { status: "ok"; token: string }
  | { status: "invalid"; errors: Record<string, string> }
  | { status: "stock"; shortages: Shortage[] }
  | { status: "error"; message: string };

export async function placeOrderAction(input: unknown): Promise<OrderResponse> {
  const parsed = placeOrderSchema.safeParse(input);
  if (!parsed.success) return { status: "invalid", errors: fieldErrors(parsed.error) };
  try {
    const db = getDb();
    if (!(await consumeLimit(db, "order", await clientIp()))) {
      return { status: "error", message: "Trop de commandes depuis votre connexion. Réessayez dans une heure." };
    }
    const result = await placeOrder(db, parsed.data);
    return result.ok
      ? { status: "ok", token: result.token }
      : { status: "stock", shortages: result.shortages };
  } catch (error) {
    logFailure("commande", error);
    return { status: "error", message: UNEXPECTED };
  }
}

export type TrackedOrder = NonNullable<Awaited<ReturnType<typeof trackOrder>>>;
export type TrackingResponse =
  | { status: "ok"; order: TrackedOrder }
  | { status: "invalid"; errors: Record<string, string> }
  | { status: "error"; message: string };

export async function trackOrderAction(input: unknown): Promise<TrackingResponse> {
  const parsed = trackingSchema.safeParse(input);
  if (!parsed.success) return { status: "invalid", errors: fieldErrors(parsed.error) };
  try {
    const db = getDb();
    if (!(await consumeLimit(db, "tracking", await clientIp()))) {
      return { status: "error", message: "Trop d’essais. Réessayez dans un quart d’heure." };
    }
    const order = await trackOrder(db, parsed.data.reference, parsed.data.phone);
    // Même réponse que la référence ou le numéro soit faux : rien à deviner.
    return order
      ? { status: "ok", order }
      : {
          status: "error",
          message: "Aucune commande ne correspond à cette référence et à ce numéro. Vérifiez les deux.",
        };
  } catch (error) {
    logFailure("suivi", error);
    return { status: "error", message: UNEXPECTED };
  }
}
