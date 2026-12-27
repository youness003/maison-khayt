import type { Metadata } from "next";
import Link from "next/link";

import { OrderTable } from "@/components/admin/order-table";
import { Thumb } from "@/components/garment";
import { getOverview, LOW_STOCK } from "@/lib/admin-queries";
import { requireAdmin } from "@/lib/auth";
import { formatPrice } from "@/lib/money";

export const metadata: Metadata = { title: "Aperçu" };

export default async function OverviewPage() {
  await requireAdmin();
  const { counts, total, revenueCents, lowStock, recent } = await getOverview();
  const soldOut = lowStock.filter((v) => v.stock === 0).length;
  const stats = [
    { label: "À confirmer", value: String(counts.get("nouvelle") ?? 0), href: "/admin/commandes?statut=nouvelle" },
    { label: "Commandes", value: String(total), href: "/admin/commandes" },
    { label: "Chiffre d’affaires, hors annulations", value: formatPrice(revenueCents) },
    { label: `Tailles à ${LOW_STOCK} pièces ou moins`, value: String(lowStock.length), href: "#stock" },
  ];
  return (
    <>
      <h1 className="text-[32px] font-semibold tracking-[-0.03em]">Aperçu</h1>
      <p className="mt-2 text-[15px] text-muted">
        Les commandes de plus de 7 jours sont effacées chaque nuit : ces chiffres portent sur ce qui reste.
      </p>
      <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line bg-line lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="relative flex flex-col-reverse justify-end gap-1 bg-paper p-5">
            <dt className="text-[14px] leading-snug text-[#5d554b]">
              {stat.href ? (
                <Link href={stat.href} className="after:absolute after:inset-0 hover:underline">
                  {stat.label}
                </Link>
              ) : (
                stat.label
              )}
            </dt>
            <dd className="text-[clamp(22px,2.6vw,32px)] font-semibold tracking-[-0.02em] tabular-nums">{stat.value}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-12">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-[22px] font-semibold tracking-[-0.02em]">Dernières commandes</h2>
          <Link href="/admin/commandes" className="link py-1 text-[15px]">
            Toutes les commandes
          </Link>
        </div>
        <div className="mt-4">
          {recent.length > 0 ? (
            <OrderTable rows={recent} />
          ) : (
            <p className="rounded-md border border-line bg-paper p-6 text-[15px]">
              Aucune commande pour l’instant. Elles apparaîtront ici dès le premier achat.
            </p>
          )}
        </div>
      </section>

      <section id="stock" className="mt-12 scroll-mt-6">
        <h2 className="text-[22px] font-semibold tracking-[-0.02em]">Stock bas</h2>
        <p className="mt-1 text-[15px] text-muted">
          {lowStock.length === 0
            ? "Toutes les tailles ont plus de 2 pièces."
            : `Dont ${soldOut} taille${soldOut > 1 ? "s" : ""} épuisée${soldOut > 1 ? "s" : ""}.`}
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {lowStock.map((item) => (
            <li
              key={`${item.productId}-${item.size}`}
              className="relative flex items-center gap-4 rounded-md border border-line bg-paper p-3 pr-5"
            >
              <Thumb garment={item.garment} width={44} height={56} />
              <Link href={`/admin/produits/${item.productId}`} className="flex-1 text-[15px] font-medium after:absolute after:inset-0 hover:underline">
                {item.name}, {item.size}
              </Link>
              <span className={`text-[15px] font-semibold tabular-nums ${item.stock === 0 ? "text-alert" : ""}`}>
                {item.stock === 0 ? "Épuisé" : item.stock}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
