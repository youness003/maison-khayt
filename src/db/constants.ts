/** Listes partagées par la base, le serveur et le navigateur (aucune dépendance). */
export const SIZES = ["S", "M", "L", "XL"] as const;
export type Size = (typeof SIZES)[number];

export const CATEGORIES = ["Tailleur", "Manteaux", "Robes"] as const;
export type Category = (typeof CATEGORIES)[number];

export const ORDER_STATUSES = [
  "nouvelle",
  "confirmee",
  "expediee",
  "livree",
  "annulee",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
