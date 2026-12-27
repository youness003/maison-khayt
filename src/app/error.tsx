"use client";

import { MessagePage } from "@/components/message-page";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main>
      <MessagePage
        title="Un fil s’est cassé"
        text="Un problème est survenu de notre côté. Réessayez dans un instant ; votre panier est conservé."
      >
        <button type="button" className="btn" onClick={() => retry()}>
          Réessayer
        </button>
        {/* Rechargement complet : la navigation interne peut être en cause. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="btn btn-outline">
          Retour à l’accueil
        </a>
      </MessagePage>
    </main>
  );
}
