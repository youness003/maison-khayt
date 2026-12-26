import { MAX_QUANTITY } from "./validation";

/** Le navigateur ne garde que des identifiants et des quantités : jamais de prix. */
export type CartLine = { variantId: number; quantity: number };

const KEY = "khayt.panier";
const EMPTY: CartLine[] = [];

let lines: CartLine[] | null = null;
const listeners = new Set<() => void>();

function parse(raw: string | null): CartLine[] {
  try {
    const data: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(data)) return EMPTY;
    const seen = new Set<number>();
    return data.flatMap((item) => {
      const { variantId, quantity } = (item ?? {}) as Partial<CartLine>;
      if (!Number.isInteger(variantId) || !Number.isInteger(quantity)) return [];
      if (seen.has(variantId!) || quantity! < 1) return [];
      seen.add(variantId!);
      return [{ variantId: variantId!, quantity: Math.min(quantity!, MAX_QUANTITY) }];
    });
  } catch {
    return EMPTY;
  }
}

function write(next: CartLine[]) {
  lines = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Navigation privée ou stockage plein : le panier vit le temps de la page.
  }
  listeners.forEach((notify) => notify());
}

function onStorage(event: StorageEvent) {
  if (event.key !== KEY && event.key !== null) return;
  lines = null;
  listeners.forEach((notify) => notify());
}

export const cartStore = {
  get(): CartLine[] {
    lines ??= parse(localStorage.getItem(KEY));
    return lines;
  },
  getServer: () => EMPTY,
  subscribe(notify: () => void) {
    if (listeners.size === 0) window.addEventListener("storage", onStorage);
    listeners.add(notify);
    return () => {
      listeners.delete(notify);
      if (listeners.size === 0) window.removeEventListener("storage", onStorage);
    };
  },
  /** La pièce ajoutée passe en tête du panier. */
  add(variantId: number, quantity = 1) {
    const current = cartStore.get();
    const before = current.find((l) => l.variantId === variantId)?.quantity ?? 0;
    write([
      { variantId, quantity: Math.min(before + quantity, MAX_QUANTITY) },
      ...current.filter((l) => l.variantId !== variantId),
    ]);
  },
  setQuantity(variantId: number, quantity: number) {
    write(
      quantity < 1
        ? cartStore.get().filter((l) => l.variantId !== variantId)
        : cartStore
            .get()
            .map((l) =>
              l.variantId === variantId ? { variantId, quantity: Math.min(quantity, MAX_QUANTITY) } : l,
            ),
    );
  },
  remove(variantId: number) {
    write(cartStore.get().filter((l) => l.variantId !== variantId));
  },
  clear() {
    write([]);
  },
};
