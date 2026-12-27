import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ProductCard } from "@/components/shop/product-card";
import { ProductView } from "@/components/shop/product-view";
import { loadCatalogue } from "@/lib/data";
import { siteUrl } from "@/lib/site";

async function findProduct(slug: string) {
  return (await loadCatalogue()).find((p) => p.slug === slug);
}

export async function generateMetadata({ params }: PageProps<"/produit/[slug]">): Promise<Metadata> {
  const product = await findProduct((await params).slug);
  if (!product) return { title: "Pièce introuvable" };
  return {
    title: product.name,
    description: product.description,
    alternates: { canonical: `/produit/${product.slug}` },
  };
}

export default async function ProductPage({ params }: PageProps<"/produit/[slug]">) {
  const catalogue = await loadCatalogue();
  const product = await findProduct((await params).slug);
  if (!product) notFound();

  const others = catalogue.filter((p) => p.id !== product.id);
  const related = [
    ...others.filter((p) => p.category === product.category),
    ...others.filter((p) => p.category !== product.category),
  ].slice(0, 4);

  const url = new URL(`/produit/${product.slug}`, siteUrl()).toString();
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    category: product.category,
    color: product.color,
    url,
    image: new URL("/opengraph-image.jpg", siteUrl()).toString(),
    brand: { "@type": "Brand", name: "Maison Khayt" },
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "MAD",
      price: (product.priceCents / 100).toFixed(2),
      availability: product.variants.some((v) => v.stock > 0)
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        // « < » est échappé : une description ne peut pas refermer la balise.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />
      <div className="mx-auto max-w-[1440px] px-5 pt-6 md:px-12">
        <nav aria-label="Fil d’Ariane" className="text-[14px] text-muted">
          <ol className="flex flex-wrap gap-x-2">
            <li>
              <Link href="/boutique" className="inline-block py-2 hover:underline">
                Boutique
              </Link>
            </li>
            <li aria-hidden="true" className="py-2">
              /
            </li>
            <li>
              <Link href={`/boutique?categorie=${product.category}`} className="inline-block py-2 hover:underline">
                {product.category}
              </Link>
            </li>
          </ol>
        </nav>
        <ProductView product={product} />
      </div>
      <section className="mt-24 border-t border-line">
        <div className="mx-auto max-w-[1440px] px-5 py-20 md:px-12">
          <h2 className="text-[clamp(26px,2.8vw,36px)] font-semibold tracking-[-0.03em]">À porter avec</h2>
          <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-14 md:gap-x-8 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} headingLevel="h3" />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
