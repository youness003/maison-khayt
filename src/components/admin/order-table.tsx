import Link from "next/link";

import type { OrderStatus } from "@/db/constants";
import { formatPrice } from "@/lib/money";
import { STATUS_LABELS } from "@/lib/order-status";

const dateTime = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Casablanca",
});
export const formatDateTime = (date: Date) => dateTime.format(date);

const STYLES: Record<OrderStatus, string> = {
  nouvelle: "bg-gold text-night",
  confirmee: "bg-[#e9dcbc] text-night",
  expediee: "bg-pill text-ink",
  livree: "bg-[#dde8dd] text-[#28492f]",
  annulee: "bg-[#f3dede] text-[#7c2323]",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-[13px] font-medium ${STYLES[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}

type Row = {
  id: number;
  reference: string;
  fullName: string;
  city: string;
  totalCents: number;
  status: OrderStatus;
  createdAt: Date;
};

export function OrderTable({ rows }: { rows: Row[] }) {
  return (
    <div className="relative overflow-x-auto rounded-md border border-line bg-paper">
      <table className="w-full min-w-[720px] text-left text-[15px]">
        <thead>
          <tr className="border-b border-line text-[14px] text-muted">
            {["Référence", "Statut", "Date", "Client", "Ville"].map((heading) => (
              <th key={heading} scope="col" className="px-4 py-3 font-medium">
                {heading}
              </th>
            ))}
            <th scope="col" className="px-4 py-3 text-right font-medium">
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((order) => (
            <tr key={order.id} className="relative border-b border-[#ece6dc] last:border-0 hover:bg-tag">
              <th scope="row" className="px-4 py-3.5 font-medium whitespace-nowrap">
                <Link href={`/admin/commandes/${order.id}`} className="underline-offset-4 after:absolute after:inset-0 hover:underline">
                  {order.reference}
                </Link>
              </th>
              <td className="px-4 py-3.5">
                <StatusBadge status={order.status} />
              </td>
              <td className="whitespace-nowrap px-4 py-3.5 tabular-nums">{formatDateTime(order.createdAt)}</td>
              <td className="px-4 py-3.5">{order.fullName}</td>
              <td className="px-4 py-3.5">{order.city}</td>
              <td className="whitespace-nowrap px-4 py-3.5 text-right font-medium tabular-nums">
                {formatPrice(order.totalCents)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
