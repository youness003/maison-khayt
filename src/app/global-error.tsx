"use client";

import "./globals.css";

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="fr">
      <body>
        <main className="mx-auto grid max-w-[560px] justify-items-start gap-5 px-5 py-28">
          <title>Erreur | Maison Khayt</title>
          <h1 className="text-[36px] font-semibold tracking-[-0.03em]">Un fil s’est cassé</h1>
          <p className="text-[17px] leading-relaxed">
            Le site n’a pas pu s’afficher. Réessayez dans un instant.
          </p>
          <button type="button" className="btn" onClick={() => retry()}>
            Réessayer
          </button>
        </main>
      </body>
    </html>
  );
}
