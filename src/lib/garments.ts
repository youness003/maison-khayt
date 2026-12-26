/**
 * Seul endroit où se trouvent les photos. Pour les remplacer : changer les trois
 * adresses, puis les mesures de CROPS si la disposition des planches change.
 */
const CDN = "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/";

const sheet = (file: string) =>
  `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(CDN + file)}&w=1360&q=85`;

export const SHEETS = {
  side: sheet("hf_20261113_115504_3ab92758-5854-4a1c-85db-ff8efd929e86.png"),
  front: sheet("hf_20261113_115743_54dc8c72-0be0-4858-bd0c-10ecb399c16c.png"),
  back: sheet("hf_20261113_115613_7d45aea6-1bea-41ff-b878-72d7c8bcb9da.png"),
} as const;

export type View = keyof typeof SHEETS;

export const VIEW_LABELS: Record<View, string> = {
  front: "de face",
  back: "de dos",
  side: "de profil",
};

/** [y, hauteur, x du crochet], en pixels de planche. Chaque recadrage part du crochet. */
const CROPS: Record<View, [number, number, number][]> = {
  side: [
    [44, 619, 185], [45, 860, 514], [45, 876, 834], [45, 606, 1169],
    [1024, 937, 177], [1024, 936, 511], [1024, 907, 825], [1024, 962, 1166],
  ],
  front: [
    [79, 552, 175], [76, 900, 511], [76, 913, 848], [80, 550, 1179],
    [1024, 936, 177], [1024, 940, 513], [1024, 894, 851], [1024, 938, 1185],
  ],
  back: [
    [76, 515, 176], [60, 890, 508], [60, 901, 845], [76, 520, 1180],
    [1026, 931, 175], [1026, 929, 508], [1024, 901, 845], [1024, 934, 1184],
  ],
};

export const CROP_WIDTH = 340;

export function crop(garment: number, view: View) {
  const [y, h, hookX] = CROPS[view][garment];
  return { y, height: h + 6, hookX };
}

/** Hauteur de la vue la plus haute parmi celles demandées, en pixels de planche. */
export function tallest(garment: number, views: View[]) {
  return Math.max(...views.map((view) => crop(garment, view).height));
}
