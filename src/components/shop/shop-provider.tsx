"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { cartStore, type CartLine } from "@/lib/cart-store";
import type { CatalogueProduct, CatalogueVariant } from "@/lib/catalogue";
import { computeTotals, type Totals } from "@/lib/money";
import { MAX_PIECES } from "@/lib/validation";

export type ResolvedLine = CartLine & { product: CatalogueProduct; variant: CatalogueVariant };
type Panel = "cart" | "search" | "menu" | null;

type Shop = {
  catalogue: CatalogueProduct[];
  refresh: () => Promise<void>;
  lines: ResolvedLine[];
  /** Pièces du panier qui ne sont plus en vente. */
  missing: number[];
  count: number;
  /** Pièces à retirer pour respecter la limite par commande. */
  excess: number;
  totals: Totals;
  panel: Panel;
  openPanel: (panel: Exclude<Panel, null>) => void;
  closePanel: () => void;
  announce: (message: string) => void;
};

const ShopContext = createContext<Shop | null>(null);

export function useShop() {
  const shop = useContext(ShopContext);
  if (!shop) throw new Error("useShop doit être utilisé dans ShopProvider");
  return shop;
}

export function ShopProvider({
  initialCatalogue,
  children,
}: {
  initialCatalogue: CatalogueProduct[];
  children: React.ReactNode;
}) {
  const [catalogue, setCatalogue] = useState(initialCatalogue);
  const cart = useSyncExternalStore(cartStore.subscribe, cartStore.get, cartStore.getServer);
  const [panel, setPanel] = useState<Panel>(null);
  const [message, setMessage] = useState("");
  const pathname = usePathname();
  const lastPath = useRef(pathname);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/catalogue", { cache: "no-store" });
      if (response.ok) setCatalogue(await response.json());
    } catch {
      // Hors ligne : on garde les dernières données, le serveur tranchera à la commande.
    }
  }, []);

  const openPanel = useCallback(
    (next: Exclude<Panel, null>) => {
      setPanel(next);
      if (next === "cart") void refresh();
    },
    [refresh],
  );
  const closePanel = useCallback(() => setPanel(null), []);

  const announce = useCallback((text: string) => {
    // Vider d’abord : un même message répété est ainsi relu.
    setMessage("");
    window.setTimeout(() => setMessage(text), 60);
  }, []);

  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    closePanel();
    // La mise en page survit aux navigations : on relit prix et stocks à chaque page.
    void refresh();
  }, [pathname, closePanel, refresh]);

  const value = useMemo<Shop>(() => {
    const index = new Map(
      catalogue.flatMap((product) =>
        product.variants.map((variant) => [variant.id, { product, variant }] as const),
      ),
    );
    const lines: ResolvedLine[] = [];
    const missing: number[] = [];
    for (const line of cart) {
      const found = index.get(line.variantId);
      if (found) lines.push({ ...line, ...found });
      else missing.push(line.variantId);
    }
    const count = lines.reduce((sum, line) => sum + line.quantity, 0);
    return {
      catalogue,
      refresh,
      lines,
      missing,
      count,
      excess: Math.max(0, count - MAX_PIECES),
      totals: computeTotals(
        lines.map((l) => ({ unitPriceCents: l.product.priceCents, quantity: l.quantity })),
      ),
      panel,
      openPanel,
      closePanel,
      announce,
    };
  }, [catalogue, cart, panel, refresh, openPanel, closePanel, announce]);

  return (
    <ShopContext value={value}>
      {children}
      <div role="status" aria-live="polite" className="sr-only">
        {message}
      </div>
    </ShopContext>
  );
}
