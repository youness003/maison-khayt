const whole = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });
const exact = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 189000 → « 1 890 DH », 245050 → « 2 450,50 DH » (espaces insécables, pour ne jamais couper un prix). */
export function formatPrice(cents: number) {
  const amount = (cents % 100 === 0 ? whole : exact).format(cents / 100).replace(/\s/g, "\u00a0");
  return `${amount}\u00a0DH`;
}

export const SHIPPING_CENTS = 3_500;
export const FREE_SHIPPING_FROM_CENTS = 150_000;

export type Totals = {
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  /** Ce qu’il manque pour la livraison offerte (0 si elle est acquise). */
  untilFreeShippingCents: number;
};

export function computeTotals(
  lines: { unitPriceCents: number; quantity: number }[],
): Totals {
  const subtotalCents = lines.reduce((sum, l) => sum + l.unitPriceCents * l.quantity, 0);
  const free = subtotalCents >= FREE_SHIPPING_FROM_CENTS;
  const shippingCents = subtotalCents === 0 || free ? 0 : SHIPPING_CENTS;
  return {
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
    untilFreeShippingCents: free ? 0 : FREE_SHIPPING_FROM_CENTS - subtotalCents,
  };
}
