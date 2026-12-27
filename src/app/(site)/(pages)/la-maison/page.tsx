import type { Metadata } from "next";
import Link from "next/link";

import { Face, garmentLabel } from "@/components/garment";
import type { View } from "@/lib/garments";

export const metadata: Metadata = {
  title: "La Maison",
  description: "Khayt veut dire fil. L’idée derrière la collection : huit pièces, trois coupes, cinq couleurs.",
  alternates: { canonical: "/la-maison" },
};

const CUTS: { title: string; text: string; garment: number; view: View; alt: string }[] = [
  {
    title: "Le tailleur",
    text: "Deux boutons, un col cranté, une épaule nette. Le blazer existe en noir et en taupe, avec une fente au milieu du dos pour que rien ne tire quand on s’assoit.",
    garment: 0,
    view: "front",
    alt: "Blazer noir",
  },
  {
    title: "Le trench",
    text: "Long, croisé, ceinturé. Le bavolet et les pattes d’épaule viennent du vêtement de pluie d’origine. La longueur, elle, est faite pour accompagner une robe.",
    garment: 1,
    view: "back",
    alt: "Trench ivoire",
  },
  {
    title: "La robe",
    text: "De fines bretelles, un buste ajusté, puis un satiné qui s’évase jusqu’à la cheville. Sur les robes bordeaux, les bretelles se croisent dans le dos.",
    garment: 2,
    view: "back",
    alt: "Robe fluide bordeaux",
  },
];

export default function MaisonPage() {
  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-10 md:px-12 md:pt-16">
      <h1 className="max-w-[16ch] text-[clamp(36px,5.4vw,72px)] font-semibold leading-[1.05] tracking-[-0.04em]">
        Tout tient à un fil
      </h1>
      <div className="mt-8 grid max-w-[68ch] gap-5 text-[18px] leading-[1.65] text-[#4f473e]">
        <p>
          <em>Khayt</em> est le mot arabe pour fil. C’est le nom que nous avons choisi pour une maison
          marocaine imaginaire, qui préfère peu de pièces à beaucoup de choix.
        </p>
        <p>
          La collection en compte huit, dans cinq couleurs : noir, ivoire, taupe, champagne et bordeaux.
          Chaque blazer va avec chaque robe, chaque trench se pose sur l’ensemble. C’est la seule
          règle.
        </p>
      </div>

      <div className="mt-20 grid gap-x-10 gap-y-20 md:grid-cols-3">
        {CUTS.map((cut) => (
          <section key={cut.title} className="flex flex-col">
            <div className="relative h-[470px] [--s:0.48px]">
              <div className="rod absolute inset-x-0 top-1" />
              <div className="absolute left-1/2 top-[5px]">
                <Face garment={cut.garment} view={cut.view} label={garmentLabel(cut.alt, cut.view)} />
              </div>
            </div>
            <h2 className="mt-4 text-[24px] font-semibold tracking-[-0.02em]">{cut.title}</h2>
            <p className="mt-2.5 text-[16px] leading-[1.65] text-[#4f473e]">{cut.text}</p>
          </section>
        ))}
      </div>

      <div className="mt-20 border-t border-line pt-10">
        <p className="max-w-[62ch] text-[17px] leading-relaxed text-[#4f473e]">
          Maison Khayt est une marque fictive, créée pour montrer une boutique en ligne complète. Les pièces
          ne sont pas à vendre, mais tout le parcours fonctionne, du cintre à la confirmation.
        </p>
        <Link href="/boutique" className="btn mt-7">
          Voir la collection
        </Link>
      </div>
    </div>
  );
}
