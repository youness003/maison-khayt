import type { Metadata } from "next";

import { ProsePage } from "@/components/prose-page";
import { ORDER_RETENTION_DAYS } from "@/lib/orders";

export const metadata: Metadata = {
  title: "Confidentialité",
  description: "Les données enregistrées par ce site de démonstration, et leur durée de conservation.",
  alternates: { canonical: "/confidentialite" },
};

export default function PrivacyPage() {
  return (
    <ProsePage
      title="Confidentialité"
      intro="Ce site est une démonstration. N’y saisissez pas vos vraies coordonnées : inventez-les, tout fonctionnera de la même façon."
    >
      <section>
        <h2>Quand vous passez commande</h2>
        <p>
          Le nom, le téléphone, la ville, l’adresse et la note saisis sont enregistrés avec la commande.
          Ils sont effacés automatiquement au bout de {ORDER_RETENTION_DAYS} jours. Ils ne servent ni à vous
          contacter, ni à la publicité.
        </p>
      </section>
      <section>
        <h2>Dans votre navigateur</h2>
        <p>
          Le panier est gardé dans le stockage local de votre navigateur : des numéros de pièces et des
          quantités, rien d’autre. Le site ne dépose aucun cookie publicitaire ou de mesure
          d’audience. Le seul cookie existant sert à la connexion de l’administrateur.
        </p>
      </section>
      <section>
        <h2>Votre adresse IP</h2>
        <p>
          Pour bloquer les envois abusifs, le site compte les tentatives par connexion. Il garde une empreinte
          chiffrée de l’adresse IP, pas l’adresse elle-même, et l’efface dans la journée ou le
          lendemain.
        </p>
      </section>
      <section>
        <h2>Les services utilisés</h2>
        <p>
          Le site est hébergé par Vercel et sa base de données par Neon, à Francfort. Les photos sont
          chargées depuis images.higgs.ai, qui reçoit donc votre adresse IP, comme tout serveur
          d’images.
        </p>
      </section>
    </ProsePage>
  );
}
