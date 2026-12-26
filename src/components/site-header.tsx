"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { NAV_LINKS, UTILITY_LINKS } from "@/lib/site";

import { BagIcon, MenuIcon, SearchIcon } from "./icons";
import { useShop } from "./shop/shop-provider";
import "./site-header.css";

export function SiteHeader({ variant }: { variant: "hero" | "page" }) {
  const { count, panel, openPanel } = useShop();
  const pathname = usePathname();
  return (
    <header className={`sh sh-${variant}`}>
      <nav className="sh-utility" aria-label="Aide">
        {UTILITY_LINKS.map((link) => (
          <Link key={link.href} href={link.href}>
            {link.label}
          </Link>
        ))}
      </nav>
      <div className="sh-nav">
        <Link href="/" className="sh-mark" aria-label="Maison Khayt, accueil">
          MAISON KHAYT
        </Link>
        <nav className="sh-links" aria-label="Navigation principale">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="sh-tools">
          <button
            type="button"
            className="sh-search"
            aria-label="Rechercher une pièce"
            aria-haspopup="dialog"
            onClick={() => openPanel("search")}
          >
            <SearchIcon />
            <span aria-hidden="true">Rechercher</span>
          </button>
          <button
            type="button"
            className="sh-bag"
            data-bag
            aria-label={count === 0 ? "Panier, vide" : `Panier, ${count} pièce${count > 1 ? "s" : ""}`}
            aria-haspopup="dialog"
            aria-expanded={panel === "cart"}
            onClick={() => openPanel("cart")}
          >
            <BagIcon />
            {count > 0 && (
              <span className="sh-badge" data-badge>
                {count}
              </span>
            )}
          </button>
          <button
            type="button"
            className="sh-menu"
            aria-label="Menu"
            aria-haspopup="dialog"
            aria-expanded={panel === "menu"}
            onClick={() => openPanel("menu")}
          >
            <MenuIcon />
          </button>
        </div>
      </div>
    </header>
  );
}
