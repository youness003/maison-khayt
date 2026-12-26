"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";

import { NAV_LINKS, UTILITY_LINKS } from "@/lib/site";

import { CloseIcon, SearchIcon } from "../icons";
import { useOverlay } from "../use-overlay";
import { useShop } from "./shop-provider";

export function MobileMenu() {
  const { panel, openPanel, closePanel } = useShop();
  const open = panel === "menu";
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  useOverlay(open, ref, closePanel);
  return (
    <>
      <div className="veil" data-open={open} onClick={closePanel} aria-hidden="true" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        inert={!open}
        tabIndex={-1}
        className="drawer !w-[min(340px,86vw)] p-6"
        data-open={open}
      >
        <button
          type="button"
          data-autofocus
          className="ml-auto grid h-11 w-11 place-items-center rounded-full bg-[#efeae2]"
          aria-label="Fermer le menu"
          onClick={closePanel}
        >
          <CloseIcon className="h-5 w-5" />
        </button>
        <nav aria-label="Navigation principale" className="mt-4">
          <ul>
            {NAV_LINKS.map((link) => (
              <li key={link.href} className="border-b border-[#ece6dc]">
                <Link
                  href={link.href}
                  onClick={closePanel}
                  aria-current={pathname === link.href ? "page" : undefined}
                  className="block py-4 text-[22px] font-medium tracking-[-0.01em] aria-[current=page]:text-gold-deep"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="mt-6 flex h-12 w-full items-center gap-3 rounded-full bg-pill px-6 text-[16px] text-[#5d574f]"
            onClick={() => openPanel("search")}
          >
            <SearchIcon className="h-5 w-5" /> Rechercher
          </button>
          <ul className="mt-6 text-[16px] text-[#645c52]">
            {UTILITY_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} onClick={closePanel} className="block py-2.5">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </>
  );
}
