import type { Metadata } from "next";
import Link from "next/link";

import { ProsePage } from "@/components/prose-page";
import { FREE_SHIPPING_FROM_CENTS, formatPrice, SHIPPING_CENTS } from "@/lib/money";
import { MAX_PIECES } from "@/lib/validation";

export const metadata: Metadata = {
  title: "Livraison & retours",
  description: "Tarif de livraison au Maroc, paiement à la livraison, annulation et retours.",
  alternates: { canonical: "/livraison-retours" },
};

export default function ShippingPage() {
  return (
    <ProsePage
      title="Livraison & retours"
      intro="Un seul tarif pour tout le Maroc, et un paiement en espèces quand la pièce est entre vos mains."
    >
      <section>
        <h2>Combien coûte la livraison ?</h2>
        <p>
          {formatPrice(SHIPPING_CENTS)}, quelle que soit la ville. Elle est offerte dès{" "}
          {formatPrice(FREE_SHIPPING_FROM_CENTS)} d’achat. Une commande contient {MAX_PIECES} pièces au
          maximum.
        </p>
      </section>
      <section>
        <h2>Comment payer ?</h2>
        <p>
          À la livraison, en espèces. Le site ne demande jamais de carte bancaire. Le montant à préparer est
          affiché sur la page de confirmation.
        </p>
      </section>
      <section>
        <h2>Où en est ma commande ?</h2>
        <p>
          La page{" "}
          <Link href="/suivi" className="link">
            Suivre ma commande
          </Link>{" "}
          l’indique, avec la référence reçue à la commande et votre numéro de téléphone.
        </p>
      </section>
      <section>
        <h2>Annulation et retours</h2>
        <p>
          Une commande peut être annulée tant qu’elle n’est pas livrée. Les pièces annulées
          retournent aussitôt en stock. Comme rien n’est payé d’avance, il n’y a rien à
          rembourser.
        </p>
      </section>
      <section className="rounded-md bg-tag p-5">
        <h2>Ceci est une démonstration</h2>
        <p>
          Maison Khayt n’existe pas : ces règles montrent le fonctionnement de la boutique, mais aucune
          pièce n’est expédiée et aucun paiement n’est demandé.
        </p>
      </section>
    </ProsePage>
  );
}
