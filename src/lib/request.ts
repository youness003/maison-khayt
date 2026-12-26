import "server-only";

import { ipAddress } from "@vercel/functions";
import { headers } from "next/headers";

/**
 * Sur Vercel, `x-real-ip` est écrit par la plateforme et ne peut pas être falsifié
 * par le visiteur. Ailleurs (en local), tout le monde partage la même clé.
 */
export async function clientIp() {
  return ipAddress({ headers: await headers() }) ?? "local";
}
