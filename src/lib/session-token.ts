import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_SECONDS = 8 * 60 * 60;

function secret() {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("SESSION_SECRET est absente ou trop courte.");
  return value;
}

/** Change avec le compte : modifier l’e-mail ou le mot de passe ferme les sessions. */
function accountVersion() {
  return createHash("sha256")
    .update(`${process.env.ADMIN_EMAIL}\n${process.env.ADMIN_PASSWORD_HASH}`)
    .digest("base64url")
    .slice(0, 16);
}

function sign(payload: string) {
  return createHmac("sha256", secret()).update(`session.${payload}`).digest();
}

export function createSessionToken(now = Date.now()) {
  const payload = Buffer.from(
    JSON.stringify({ exp: Math.floor(now / 1000) + SESSION_SECONDS, v: accountVersion() }),
  ).toString("base64url");
  return `${payload}.${sign(payload).toString("base64url")}`;
}

export function isValidSessionToken(token: string | undefined, now = Date.now()) {
  if (!token) return false;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra !== undefined) return false;
  const given = Buffer.from(signature, "base64url");
  const expected = sign(payload);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    return data.v === accountVersion() && typeof data.exp === "number" && data.exp * 1000 > now;
  } catch {
    return false;
  }
}
