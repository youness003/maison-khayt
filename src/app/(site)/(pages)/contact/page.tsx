import type { Metadata } from "next";
import Link from "next/link";

import { ProsePage } from "@/components/prose-page";
import { AUTHOR_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Une question sur une commande de démonstration ou sur la réalisation du site.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <ProsePage
      title="Contact"
      intro="Maison Khayt est une marque fictive : elle n’a ni boutique, ni standard. Voici où trouver une vraie réponse."
    >
      <section>
        <h2>À propos d’une commande</h2>
        <p>
          Son état est affiché sur la page{" "}
          <Link href="/suivi" className="link">
            Suivre ma commande
          </Link>
          . Les tarifs et les règles d’annulation sont sur{" "}
          <Link href="/livraison-retours" className="link">
            Livraison &amp; retours
          </Link>
          .
        </p>
      </section>
      <section>
        <h2>À propos du site</h2>
        <p>
          La boutique a été conçue et développée par YNS. Pour poser une question ou parler d’un projet,
          passez par son portfolio.
        </p>
        <a href={AUTHOR_URL} className="btn mt-6 !text-white">
          Voir le portfolio de YNS
        </a>
      </section>
      <section>
        <h2>À propos de vos données</h2>
        <p>
          La page{" "}
          <Link href="/confidentialite" className="link">
            Confidentialité
          </Link>{" "}
          détaille ce qui est enregistré et quand c’est effacé.
        </p>
      </section>
    </ProsePage>
  );
}
