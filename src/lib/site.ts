/** Adresse publique du site, pour le référencement et les partages. */
export function siteUrl() {
  const explicit = process.env.SITE_URL;
  if (explicit) return new URL(explicit);
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return new URL(vercel ? `https://${vercel}` : "http://localhost:3000");
}

export const AUTHOR_URL = "https://ynskourri.vercel.app";

export const NAV_LINKS = [
  { href: "/", label: "Accueil" },
  { href: "/boutique", label: "Boutique" },
  { href: "/la-maison", label: "La Maison" },
  { href: "/contact", label: "Contact" },
] as const;

export const UTILITY_LINKS = [
  { href: "/livraison-retours", label: "Livraison & retours" },
  { href: "/suivi", label: "Suivre ma commande" },
] as const;
