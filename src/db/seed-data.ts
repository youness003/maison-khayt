import type { Category, Size } from "./schema";

type SeedProduct = {
  garment: number;
  slug: string;
  name: string;
  category: Category;
  color: string;
  priceCents: number;
  description: string;
  stock: Record<Size, number>;
};

export const SEED_PRODUCTS: SeedProduct[] = [
  {
    garment: 0,
    slug: "blazer-noir",
    name: "Blazer Noir",
    category: "Tailleur",
    color: "Noir",
    priceCents: 189_000,
    description:
      "Un blazer droit à deux boutons, au col cranté net et aux épaules structurées. Poches à rabat, poche poitrine passepoilée et fente au milieu du dos. Il se porte ouvert sur une robe fluide ou fermé, comme une veste de tailleur.",
    stock: { S: 5, M: 7, L: 4, XL: 2 },
  },
  {
    garment: 1,
    slug: "trench-ivoire",
    name: "Trench Ivoire",
    category: "Manteaux",
    color: "Ivoire",
    priceCents: 249_000,
    description:
      "Un trench long à double boutonnage, resserré à la taille par une ceinture à boucle sombre. Pattes d'épaule, poignets sanglés et bavolet au dos reprennent les codes du genre. La fente arrière libère le pas.",
    stock: { S: 3, M: 5, L: 3, XL: 0 },
  },
  {
    garment: 2,
    slug: "robe-fluide-bordeaux",
    name: "Robe Fluide Bordeaux",
    category: "Robes",
    color: "Bordeaux",
    priceCents: 129_000,
    description:
      "Une robe longue à fines bretelles et décolleté en V, dans un satiné bordeaux profond. Le buste est ajusté, puis la jupe s'évase jusqu'à la cheville. Au dos, les bretelles se croisent sur un décolleté en pointe.",
    stock: { S: 6, M: 8, L: 5, XL: 3 },
  },
  {
    garment: 3,
    slug: "blazer-taupe",
    name: "Blazer Taupe",
    category: "Tailleur",
    color: "Taupe",
    priceCents: 179_000,
    description:
      "La coupe de notre blazer à deux boutons, dans un taupe légèrement chiné. Col cranté, poches à rabat et boutons sombres aux poignets. Une couleur douce qui s'accorde aussi bien à l'ivoire qu'au bordeaux.",
    stock: { S: 4, M: 6, L: 0, XL: 2 },
  },
  {
    garment: 4,
    slug: "robe-fluide-champagne",
    name: "Robe Fluide Champagne",
    category: "Robes",
    color: "Champagne",
    priceCents: 129_000,
    description:
      "Une robe longue à fines bretelles, au satiné champagne qui prend la lumière à chaque pas. Le décolleté en V et la taille soulignée laissent place à une jupe ample. Le dos est légèrement dégagé.",
    stock: { S: 5, M: 6, L: 6, XL: 4 },
  },
  {
    garment: 5,
    slug: "robe-fluide-nacre",
    name: "Robe Fluide Nacre",
    category: "Robes",
    color: "Ivoire",
    priceCents: 119_000,
    description:
      "Une robe longue à fines bretelles, dans un ivoire nacré très lumineux. Buste ajusté, décolleté en V et jupe évasée qui tombe en plis souples. Une pièce simple, à porter seule ou sous un blazer.",
    stock: { S: 7, M: 8, L: 5, XL: 1 },
  },
  {
    garment: 6,
    slug: "trench-taupe",
    name: "Trench Taupe",
    category: "Manteaux",
    color: "Taupe",
    priceCents: 239_000,
    description:
      "Un trench long à double boutonnage, dans un taupe mat facile à vivre. La ceinture marque la taille, les poignets sanglés et le bavolet finissent la ligne. Au dos, deux anneaux métalliques et une longue fente.",
    stock: { S: 2, M: 4, L: 3, XL: 2 },
  },
  {
    garment: 7,
    slug: "robe-du-soir-bordeaux",
    name: "Robe du Soir Bordeaux",
    category: "Robes",
    color: "Bordeaux",
    priceCents: 279_000,
    description:
      "La pièce du soir de la collection : un satiné bordeaux, un buste froncé et un décolleté plongeant. La jupe, plus ample, descend jusqu'au sol. Les bretelles croisées dessinent un dos nu en pointe.",
    stock: { S: 0, M: 3, L: 2, XL: 1 },
  },
];
