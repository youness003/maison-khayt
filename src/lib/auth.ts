import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { createSessionToken, isValidSessionToken, SESSION_SECONDS } from "./session-token";

// Le préfixe __Host- interdit au navigateur d’accepter ce cookie sans Secure,
// avec un Domain, ou sur un autre chemin que « / ».
const COOKIE = "__Host-khayt-admin";
const options = { httpOnly: true, secure: true, sameSite: "lax", path: "/" } as const;

export async function isAdmin() {
  return isValidSessionToken((await cookies()).get(COOKIE)?.value);
}

/** À appeler dans CHAQUE page et CHAQUE action de l’administration. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/connexion");
}

export async function openSession() {
  (await cookies()).set(COOKIE, createSessionToken(), { ...options, maxAge: SESSION_SECONDS });
}

export async function closeSession() {
  (await cookies()).set(COOKIE, "", { ...options, maxAge: 0 });
}
