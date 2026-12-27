import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Page introuvable", robots: { index: false } };

/** Toute adresse inconnue garde l’en-tête et le pied de page du site. */
export default function UnknownPage(): never {
  notFound();
}
