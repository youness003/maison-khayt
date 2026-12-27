import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { formatDateTime, StatusBadge } from "@/components/admin/order-table";
import { StatusActions } from "@/components/admin/status-actions";
import { Thumb } from "@/components/garment";
import { getDb } from "@/db";
import { getOrder } from "@/lib/admin-queries";
import { requireAdmin } from "@/lib/auth";
import { formatPrice } from "@/lib/money";
import { getOrderItems } from "@/lib/orders";
import { formatPhone } from "@/lib/phone";

export const metadata: Metadata = { title: "Commande" };

export default async function OrderPage({ params }: PageProps<"/admin/commandes/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const order = /^\d{1,9}$/.test(id) ? await getOrder(Number(id)) : undefined;
  if (!order) notFound();
  const items = await getOrderItems(getDb(), order.id);

  return (
    <>
      <Link href="/admin/commandes" className="link py-1 text-[15px]">
        Commandes
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <h1 className="text-[32px] font-semibold tracking-[-0.03em]">{order.reference}</h1>
        <StatusBadge status={order.status} />
      </div>
      <p className="mt-1.5 text-[15px] text-muted">Passée le {formatDateTime(order.createdAt)}</p>
      <div className="mt-6">
        <StatusActions key={order.status} orderId={order.id} status={order.status} />
      </div>
      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="rounded-md border border-line bg-paper p-5 md:p-6">
          <h2 className="text-[18px] font-semibold">Pièces</h2>
          <ul>
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-4 border-b border-[#ece6dc] py-4">
                <Thumb garment={item.garment} width={52} height={68} />
                <div className="flex-1 text-[15px]">
                  <p className="font-medium">{item.productName}</p>
                  <p className="text-[#5d554b]">
                    Taille {item.size}, {item.quantity} × {formatPrice(item.unitPriceCents)}
                  </p>
                </div>
                <p className="text-[15px] font-semibold tabular-nums">
                  {formatPrice(item.unitPriceCents * item.quantity)}
                </p>
              </li>
            ))}
          </ul>
          <dl className="mt-4 grid gap-1.5 text-[15px] tabular-nums">
            {[
              ["Sous-total", formatPrice(order.subtotalCents)],
              ["Livraison", order.shippingCents === 0 ? "Offerte" : formatPrice(order.shippingCents)],
            ].map(([term, value]) => (
              <div key={term} className="flex justify-between">
                <dt className="text-[#5d554b]">{term}</dt>
                <dd>{value}</dd>
              </div>
            ))}
            <div className="flex justify-between text-[18px] font-semibold">
              <dt>À encaisser</dt>
              <dd>{formatPrice(order.totalCents)}</dd>
            </div>
          </dl>
        </section>
        <section className="rounded-md border border-line bg-paper p-5 md:p-6">
          <h2 className="text-[18px] font-semibold">Livraison</h2>
          <dl className="mt-3 grid gap-3.5 text-[15px]">
            {[
              ["Client", order.fullName],
              ["Téléphone", formatPhone(order.phone)],
              ["Ville", order.city],
              ["Adresse", order.address],
              ["Note", order.note ?? "Aucune"],
            ].map(([term, value]) => (
              <div key={term}>
                <dt className="text-[14px] text-muted">{term}</dt>
                <dd className="break-words">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  );
}
