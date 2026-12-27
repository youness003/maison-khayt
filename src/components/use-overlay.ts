"use client";

import { useEffect, type RefObject } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

let locks = 0;

/** Bloque le défilement en compensant la barre, pour que la page ne bouge pas. */
function lockScroll() {
  const root = document.documentElement;
  if (locks++ === 0) {
    const bar = window.innerWidth - root.clientWidth;
    root.style.overflow = "hidden";
    if (bar > 0) root.style.paddingRight = `${bar}px`;
  }
  return () => {
    if (--locks === 0) {
      root.style.overflow = "";
      root.style.paddingRight = "";
    }
  };
}

/**
 * Comportement commun aux fenêtres et aux volets : le focus y entre, y reste, et
 * retourne d’où il vient ; Échap ferme.
 */
export function useOverlay(
  open: boolean,
  ref: RefObject<HTMLElement | null>,
  onClose: () => void,
  { lock = true, returnFocus }: { lock?: boolean; returnFocus?: () => HTMLElement | null } = {},
) {
  useEffect(() => {
    if (!open || !ref.current) return;
    const root = ref.current;
    const opener = document.activeElement as HTMLElement | null;
    const unlock = lock ? lockScroll() : undefined;
    const first = root.querySelector<HTMLElement>("[data-autofocus]") ?? root;
    first.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const items = [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden",
      );
      if (items.length === 0) return event.preventDefault();
      const index = items.indexOf(document.activeElement as HTMLElement);
      if (event.shiftKey && index <= 0) {
        event.preventDefault();
        items[items.length - 1].focus();
      } else if (!event.shiftKey && (index === -1 || index === items.length - 1)) {
        event.preventDefault();
        items[0].focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      unlock?.();
      const target = returnFocus?.() ?? opener;
      // Ne vole pas le focus s’il est déjà parti ailleurs.
      if (root.contains(document.activeElement) || document.activeElement === document.body) {
        target?.focus({ preventScroll: true });
      }
    };
    // onClose et returnFocus sont lus à l’ouverture : les fonctions passées sont stables.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, lock]);
}
