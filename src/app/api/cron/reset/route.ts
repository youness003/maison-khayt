import { createHash, timingSafeEqual } from "node:crypto";

import { getDb } from "@/db";
import { resetDemo } from "@/lib/orders";

export const dynamic = "force-dynamic";

const digest = (value: string) => createHash("sha256").update(value).digest();

/** Appelée chaque nuit par Vercel Cron (voir vercel.json). */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const given = request.headers.get("authorization") ?? "";
  if (!secret || !timingSafeEqual(digest(given), digest(`Bearer ${secret}`))) {
    return Response.json({ error: "Accès refusé" }, { status: 401 });
  }
  const result = await resetDemo(getDb());
  console.log(`[cron] démonstration remise à zéro, commandes supprimées : ${result.deletedOrders}`);
  return Response.json({ ok: true, ...result });
}
