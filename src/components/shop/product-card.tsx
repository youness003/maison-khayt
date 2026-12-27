import Link from "next/link";

import type { CatalogueProduct } from "@/lib/catalogue";
import { formatPrice } from "@/lib/money";

import { Face, garmentLabel } from "../garment";

export function ProductCard({
  product,
  headingLevel: Heading = "h2",
}: {
  product: CatalogueProduct;
  headingLevel?: "h2" | "h3";
}) {
  const available = product.variants.filter((v) => v.stock > 0).map((v) => v.size);
  return (
    <article className="card relative">
      <div className="card-frame">
        <div className="card-hang">
          <div className="rod" />
          <div className="hook">
            <Face garment={product.garment} view="front" label={garmentLabel(product.name, "front")} />
            <Face garment={product.garment} view="back" />
          </div>
        </div>
      </div>
      <div className="mt-5 border-t border-line pt-4">
        <Heading className="text-[16px] font-medium leading-snug">
          {/* Le lien couvre toute la carte. */}
          <Link
            href={`/produit/${product.slug}`}
            className="underline-offset-4 after:absolute after:inset-0 hover:underline"
          >
            {product.name}
          </Link>
        </Heading>
        <p className="mt-1 text-[16px] font-semibold tabular-nums">{formatPrice(product.priceCents)}</p>
        <p className="mt-1 text-[14px] text-muted">
          {available.length === 0 ? "Épuisé" : available.join(", ")}
        </p>
      </div>
    </article>
  );
}
