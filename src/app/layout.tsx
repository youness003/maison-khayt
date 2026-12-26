import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { connection } from "next/server";

import { siteUrl } from "@/lib/site";

import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: "500",
  variable: "--font-cormorant",
  display: "swap",
});

const description =
  "Tailleur, trenchs et robes fluides. Maison Khayt, marque de mode marocaine fictive : parcourez la collection sur son rail, livraison partout au Maroc et paiement à la livraison.";

export function generateMetadata(): Metadata {
  return {
    metadataBase: siteUrl(),
    title: { default: "Maison Khayt | Tailleur, trenchs et robes", template: "%s | Maison Khayt" },
    description,
    openGraph: { type: "website", locale: "fr_MA", siteName: "Maison Khayt" },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FAF7F2",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Le nonce de la CSP change à chaque requête : aucune page ne peut être figée au build.
  await connection();
  return (
    <html lang="fr" className={`${inter.variable} ${cormorant.variable}`}>
      <head>
        <link rel="preconnect" href="https://images.higgs.ai" />
      </head>
      <body>{children}</body>
    </html>
  );
}
