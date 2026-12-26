import Link from "next/link";

import { AUTHOR_URL } from "@/lib/site";

const COLUMNS = [
  {
    title: "Boutique",
    links: [
      { href: "/boutique", label: "Toute la collection" },
      { href: "/boutique?categorie=Tailleur", label: "Tailleur" },
      { href: "/boutique?categorie=Manteaux", label: "Manteaux" },
      { href: "/boutique?categorie=Robes", label: "Robes" },
    ],
  },
  {
    title: "Aide",
    links: [
      { href: "/suivi", label: "Suivre ma commande" },
      { href: "/livraison-retours", label: "Livraison & retours" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Maison Khayt",
    links: [
      { href: "/la-maison", label: "La Maison" },
      { href: "/confidentialite", label: "Confidentialité" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-bar">
      <div className="mx-auto max-w-[1344px] px-5 pb-10 pt-14 md:px-12 md:pt-20">
        <div className="grid gap-10 sm:grid-cols-3 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <p className="font-wordmark text-[26px] leading-none tracking-[0.075em] sm:col-span-3 lg:col-span-1">
            MAISON KHAYT
          </p>
          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <p className="text-[14px] font-semibold">{column.title}</p>
              <ul className="mt-3 text-[15px] text-[#645c52]">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="inline-block py-1.5 hover:text-ink hover:underline hover:underline-offset-4">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <p className="mt-14 border-t border-line pt-6 text-[14px] leading-relaxed text-[#645c52]">
          Maison Khayt est une marque fictive. Site de démonstration réalisé par{" "}
          <a href={AUTHOR_URL} className="link font-medium text-ink">
            YNS
          </a>
        </p>
      </div>
    </footer>
  );
}
