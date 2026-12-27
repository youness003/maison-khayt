import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Thumb } from "@/components/garment";
import { getDb } from "@/db";
import { formatPrice } from "@/lib/money";
import { getOrderByToken } from "@/lib/orders";
import { formatPhone } from "@/lib/phone";

export const metadata: Metadata = {
  title: "Commande enregistrée",
  robots: { index: false, follow: false },
};

export default async function ThankYouPage({ params }: PageProps<"/commande/merci/[token]">) {
  const found = await getOrderByToken(getDb(), (await params).token);
  if (!found) notFound();
  const { order, items } = found;

  return (
    <div className="mx-auto max-w-[760px] px-5 pb-24 pt-10 md:pt-16">
      <h1 className="text-[clamp(32px,4vw,48px)] font-semibold leading-[1.1] tracking-[-0.035em]">
        Merci, votre commande est enregistrée
      </h1>
      <p className="mt-5 text-[17px] leading-relaxed text-[#4f473e]">
        Gardez cette référence : avec votre numéro de téléphone, elle permet de suivre la commande.
      </p>
      <p
        data-testid="reference"
        className="mt-6 inline-block bg-tag px-5 py-3 text-[24px] font-semibold tracking-[0.06em]"
      >
        {order.reference}
      </p>

      <h2 className="mt-12 text-[20px] font-semibold tracking-[-0.01em]">Récapitulatif</h2>
      <ul className="mt-3 border-t border-line">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-5 border-b border-line py-4">
            <Thumb garment={item.garment} width={60} height={78} />
            <div className="flex-1">
              <p className="text-[16px] font-medium">{item.productName}</p>
              <p className="text-[15px] text-[#5d554b]">
                Taille {item.size}, quantité {item.quantity}
              </p>
            </div>
            <p className="text-[16px] font-semibold tabular-nums">
              {formatPrice(item.unitPriceCents * item.quantity)}
            </p>
          </li>
        ))}
      </ul>
      <dl className="mt-5 grid gap-2 text-[16px] tabular-nums">
        <div className="flex justify-between">
          <dt className="text-[#5d554b]">Livraison</dt>
          <dd>{order.shippingCents === 0 ? "Offerte" : formatPrice(order.shippingCents)}</dd>
        </div>
        <div className="flex items-baseline justify-between">
          <dt className="font-semibold">À régler à la livraison</dt>
          <dd className="text-[22px] font-semibold">{formatPrice(order.totalCents)}</dd>
        </div>
      </dl>
      <p className="mt-8 text-[16px] leading-relaxed text-[#4f473e]">
        Pour {order.fullName}, à {order.city}. Téléphone :{" "}
        <span className="whitespace-nowrap">{formatPhone(order.phone)}</span>.
      </p>
      <p className="mt-6 rounded-md bg-tag p-4 text-[15px] leading-relaxed">
        Site de démonstration : aucune commande ne sera livrée. Celle-ci sera effacée automatiquement après
        7 jours.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href={`/suivi?reference=${order.reference}`} className="btn">
          Suivre ma commande
        </Link>
        <Link href="/boutique" className="btn btn-outline">
          Retour à la boutique
        </Link>
      </div>
    </div>
  );
}
