/**
 * Numéros marocains : 05, 06 ou 07 suivi de huit chiffres, ou la forme
 * internationale. Renvoie toujours « +212XXXXXXXXX », ou null si le numéro est invalide.
 */
export function normalizePhone(input: string): string | null {
  const compact = input.replace(/[\s.\-()/]/g, "");
  const match = /^(?:\+212|00212|212)0?([567]\d{8})$/.exec(compact) ?? /^0([567]\d{8})$/.exec(compact);
  return match ? `+212${match[1]}` : null;
}

/** « +212612345678 » → « 06 12 34 56 78 » */
export function formatPhone(normalized: string) {
  return normalized.replace(/^\+212/, "0").replace(/(\d{2})(?=\d)/g, "$1 ");
}
