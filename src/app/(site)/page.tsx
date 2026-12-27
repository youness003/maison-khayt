import Link from "next/link";
import { preload } from "react-dom";

import { Face, garmentLabel } from "@/components/garment";
import { RailHero } from "@/components/rail/rail-hero";
import { ProductCard } from "@/components/shop/product-card";
import { SiteFooter } from "@/components/site-footer";
import { loadCatalogue } from "@/lib/data";
import { SHEETS } from "@/lib/garments";
import { FREE_SHIPPING_FROM_CENTS, formatPrice, SHIPPING_CENTS } from "@/lib/money";

/** Les quatre pièces mises en avant (index de planche). */
const SELECTION = [1, 7, 3, 5];

const FACTS = [
  {
    title: `Livraison à ${formatPrice(SHIPPING_CENTS)}`,
    text: `Partout au Maroc. Elle est offerte dès ${formatPrice(FREE_SHIPPING_FROM_CENTS)} d’achat.`,
  },
  {
    title: "Paiement à la livraison",
    text: "Vous réglez en espèces au livreur. Aucune carte bancaire n’est demandée sur le site.",
  },
  {
    title: "Suivi sans compte",
    text: "La référence de la commande et votre numéro de téléphone suffisent pour savoir où elle en est.",
  },
];

export default async function HomePage() {
  preload(SHEETS.side, { as: "image", fetchPriority: "high" });
  preload(SHEETS.front, { as: "image", fetchPriority: "high" });
  const catalogue = await loadCatalogue();
  const selection = SELECTION.flatMap((k) => catalogue.find((p) => p.garment === k) ?? []);

  return (
    <>
      <a href="#collection" className="skip-link">
        Passer à la collection
      </a>
      <main>
        <RailHero />

        <section id="collection" tabIndex={-1} className="border-t border-line outline-none">
          <div className="mx-auto max-w-[1440px] px-5 py-20 md:px-12 md:py-28">
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
              <h2 className="text-[clamp(30px,3.6vw,46px)] font-semibold leading-[1.1] tracking-[-0.03em]">
                Quatre pièces pour commencer
              </h2>
              <Link href="/boutique" className="link py-2 text-[16px] font-medium">
                Voir toute la collection
              </Link>
            </div>
            <div className="mt-14 grid grid-cols-2 gap-x-4 gap-y-14 md:gap-x-8 lg:grid-cols-4">
              {selection.map((product) => (
                <ProductCard key={product.id} product={product} headingLevel="h3" />
              ))}
            </div>
          </div>
        </section>

        <section className="overflow-clip bg-tag">
          <div className="mx-auto grid max-w-[1440px] items-center gap-12 px-5 md:grid-cols-2 md:px-12">
            <div className="pt-20 md:py-28">
              <h2 className="text-[clamp(30px,3.6vw,46px)] font-semibold leading-[1.1] tracking-[-0.03em]">
                Khayt, c’est le fil
              </h2>
              <p className="mt-6 max-w-[54ch] text-[17px] leading-[1.65] text-[#4f473e]">
                En arabe, <em>khayt</em> veut dire fil. Celui qui tient une épaule, dessine une taille
                et décide de la façon dont un tissu tombe. La collection s’en tient à huit pièces :
                deux blazers, deux trenchs et quatre robes, pensés pour se porter ensemble.
              </p>
              <Link href="/la-maison" className="btn btn-outline mt-9">
                Découvrir La Maison
              </Link>
            </div>
            <div className="relative h-[460px] self-end md:h-[620px]">
              <div className="rod absolute inset-x-0 top-6" />
              <div className="absolute left-[30%] top-[18px] [--s:0.62px] md:[--s:0.84px]">
                <Face garment={6} view="back" label={garmentLabel("Trench long taupe", "back")} />
              </div>
              <div className="absolute left-[74%] top-[25px] [--s:0.62px] md:[--s:0.84px]">
                <Face garment={4} view="side" label={garmentLabel("Robe longue champagne", "side")} />
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="titre-livraison" className="mx-auto max-w-[1440px] px-5 py-20 md:px-12 md:py-24">
          <h2 id="titre-livraison" className="sr-only">
            Livraison et paiement
          </h2>
          <dl className="grid gap-10 md:grid-cols-3 md:gap-12">
            {FACTS.map((fact) => (
              <div key={fact.title} className="border-t border-ink pt-5">
                <dt className="text-[19px] font-semibold tracking-[-0.01em]">{fact.title}</dt>
                <dd className="mt-2 max-w-[40ch] text-[16px] leading-relaxed text-[#5d554b]">{fact.text}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
