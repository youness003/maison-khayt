import Link from "next/link";

import { MessagePage } from "@/components/message-page";

export default function NotFound() {
  return (
    <main>
      <MessagePage title="Ce cintre est vide" text="La page demandée n’existe pas.">
        <Link href="/" className="btn">
          Retour à l’accueil
        </Link>
      </MessagePage>
    </main>
  );
}
