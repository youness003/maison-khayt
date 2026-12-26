import type { OrderStatus } from "@/db/constants";

export const STATUS_LABELS: Record<OrderStatus, string> = {
  nouvelle: "Nouvelle",
  confirmee: "Confirmée",
  expediee: "Expédiée",
  livree: "Livrée",
  annulee: "Annulée",
};

/** Étapes autorisées. Une commande livrée ou annulée ne bouge plus. */
export const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  nouvelle: ["confirmee", "annulee"],
  confirmee: ["expediee", "annulee"],
  expediee: ["livree", "annulee"],
  livree: [],
  annulee: [],
};
