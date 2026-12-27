import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";

import { OrderTable } from "@/components/admin/order-table";
import { ORDER_STATUSES } from "@/db/constants";
import { listOrders } from "@/lib/admin-queries";
import { requireAdmin } from "@/lib/auth";
import { STATUS_LABELS } from "@/lib/order-status";

export const metadata: Metadata = { title: "Commandes" };

export default async function OrdersPage({ searchParams }: PageProps<"/admin/commandes">) {
  await requireAdmin();
  const params = await searchParams;
  const search = typeof params.q === "string" ? params.q.slice(0, 80) : "";
  const status = ORDER_STATUSES.find((s) => s === params.statut) ?? null;
  const page = Math.min(1000, Math.max(1, Math.trunc(Number(params.page)) || 1));
  const { rows, total, pages } = await listOrders({ search, status, page });

  const pageHref = (target: number) => {
    const query = new URLSearchParams();
    if (search) query.set("q", search);
    if (status) query.set("statut", status);
    if (target > 1) query.set("page", String(target));
    return `/admin/commandes?${query}`;
  };

  return (
    <>
      <h1 className="text-[32px] font-semibold tracking-[-0.03em]">Commandes</h1>
      <Form action="/admin/commandes" className="mt-6 flex flex-wrap items-end gap-3">
        <div className="min-w-[240px] flex-1">
          <label htmlFor="q" className="mb-1.5 block text-[14px] font-medium">
            Référence, nom, ville ou téléphone
          </label>
          <input id="q" name="q" type="search" defaultValue={search} maxLength={80} className="field !min-h-11 !py-2" />
        </div>
        <div>
          <label htmlFor="statut" className="mb-1.5 block text-[14px] font-medium">
            Statut
          </label>
          <select id="statut" name="statut" defaultValue={status ?? ""} className="field !min-h-11 !py-2">
            <option value="">Tous</option>
            {ORDER_STATUSES.map((value) => (
              <option key={value} value={value}>
                {STATUS_LABELS[value]}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn btn-small">
          Filtrer
        </button>
        {(search || status) && (
          <Link href="/admin/commandes" className="link py-3 text-[15px]">
            Effacer
          </Link>
        )}
      </Form>
      <p className="mb-3 mt-8 text-[15px] text-muted" role="status">
        {total} commande{total > 1 ? "s" : ""}
      </p>
      {rows.length > 0 ? (
        <OrderTable rows={rows} />
      ) : (
        <p className="rounded-md border border-line bg-paper p-6 text-[15px]">
          {search || status ? "Aucune commande ne correspond à ces critères." : "Aucune commande pour l’instant."}
        </p>
      )}
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex items-center gap-4 text-[15px]">
          {page > 1 && (
            <Link href={pageHref(page - 1)} className="btn btn-small btn-outline">
              Précédente
            </Link>
          )}
          <span className="tabular-nums">
            Page {page} sur {pages}
          </span>
          {page < pages && (
            <Link href={pageHref(page + 1)} className="btn btn-small btn-outline">
              Suivante
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
