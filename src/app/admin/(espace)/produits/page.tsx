import type { Metadata } from "next";
import Link from "next/link";

import { Thumb } from "@/components/garment";
import { SIZES } from "@/db/constants";
import { listProducts } from "@/lib/admin-queries";
import { requireAdmin } from "@/lib/auth";
import { formatPrice } from "@/lib/money";

export const metadata: Metadata = { title: "Produits" };

export default async function ProductsPage() {
  await requireAdmin();
  const products = await listProducts();
  return (
    <>
      <h1 className="text-[32px] font-semibold tracking-[-0.03em]">Produits</h1>
      <div className="relative mt-6 overflow-x-auto rounded-md border border-line bg-paper">
        <table className="w-full min-w-[680px] text-left text-[15px]">
          <thead>
            <tr className="border-b border-line text-[14px] text-muted">
              <th scope="col" className="px-4 py-3 font-medium">
                Pièce
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Prix
              </th>
              {SIZES.map((size) => (
                <th key={size} scope="col" className="px-4 py-3 text-right font-medium">
                  <span className="sr-only">Stock en taille </span>
                  {size}
                </th>
              ))}
              <th scope="col" className="px-4 py-3 font-medium">
                En vente
              </th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {products.map((product) => (
              <tr key={product.id} className="relative border-b border-[#ece6dc] last:border-0 hover:bg-tag">
                <th scope="row" className="px-4 py-3 font-medium">
                  <span className="flex items-center gap-4">
                    <Thumb garment={product.garment} width={44} height={56} />
                    <Link href={`/admin/produits/${product.id}`} className="underline-offset-4 after:absolute after:inset-0 hover:underline">
                      {product.name}
                    </Link>
                  </span>
                </th>
                <td className="whitespace-nowrap px-4 py-3 text-right">{formatPrice(product.priceCents)}</td>
                {product.variants.map((variant) => (
                  <td
                    key={variant.id}
                    className={`px-4 py-3 text-right ${variant.stock === 0 ? "font-semibold text-alert" : ""}`}
                  >
                    {variant.stock}
                  </td>
                ))}
                <td className="px-4 py-3">{product.visible ? "Oui" : "Masqué"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
