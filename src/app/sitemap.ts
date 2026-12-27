import type { MetadataRoute } from "next";

import { loadCatalogue } from "@/lib/data";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

const PAGES = ["/", "/boutique", "/la-maison", "/contact", "/livraison-retours", "/suivi", "/confidentialite"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = (await loadCatalogue()).map((product) => `/produit/${product.slug}`);
  return [...PAGES, ...products].map((path) => ({ url: new URL(path, siteUrl()).toString() }));
}
