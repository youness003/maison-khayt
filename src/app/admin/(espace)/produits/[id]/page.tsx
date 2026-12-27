import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ProductForm } from "@/components/admin/product-form";
import { Thumb } from "@/components/garment";
import { listProducts } from "@/lib/admin-queries";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Modifier un produit" };

export default async function EditProductPage({ params }: PageProps<"/admin/produits/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const product = (await listProducts()).find((p) => String(p.id) === id);
  if (!product) notFound();
  return (
    <>
      <Link href="/admin/produits" className="link py-1 text-[15px]">
        Produits
      </Link>
      <h1 className="mt-3 text-[32px] font-semibold tracking-[-0.03em]">{product.name}</h1>
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_auto]">
        <ProductForm product={product} />
        <div className="order-first flex gap-3 lg:order-none lg:flex-col">
          {(["front", "back", "side"] as const).map((view) => (
            <Thumb key={view} garment={product.garment} view={view} name={product.name} width={110} height={150} />
          ))}
        </div>
      </div>
    </>
  );
}
