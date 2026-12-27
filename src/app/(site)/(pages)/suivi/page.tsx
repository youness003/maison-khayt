import type { Metadata } from "next";

import { TrackingForm } from "@/components/shop/tracking-form";

export const metadata: Metadata = {
  title: "Suivre ma commande",
  description: "Suivez une commande Maison Khayt avec sa référence et votre numéro de téléphone.",
  alternates: { canonical: "/suivi" },
};

export default async function TrackingPage({ searchParams }: PageProps<"/suivi">) {
  const { reference } = await searchParams;
  const initial = typeof reference === "string" ? reference.slice(0, 20) : "";
  return (
    <div className="mx-auto max-w-[1180px] px-5 pb-24 pt-10 md:px-12 md:pt-16">
      <h1 className="text-[clamp(32px,4vw,48px)] font-semibold leading-[1.1] tracking-[-0.035em]">
        Suivre ma commande
      </h1>
      <p className="mb-10 mt-4 max-w-[56ch] text-[17px] leading-relaxed text-[#4f473e]">
        La référence figure sur la page affichée après votre commande. Elle commence par MK.
      </p>
      <TrackingForm initialReference={initial} />
    </div>
  );
}
