import Link from "next/link";

import { MessagePage } from "@/components/message-page";

export default function NotFound() {
  return (
    <MessagePage
      title="Ce cintre est vide"
      text="La page demandée n’existe pas, ou la pièce n’est plus en vente."
    >
      <Link href="/boutique" className="btn">
        Voir la collection
      </Link>
      <Link href="/" className="btn btn-outline">
        Retour à l’accueil
      </Link>
    </MessagePage>
  );
}
