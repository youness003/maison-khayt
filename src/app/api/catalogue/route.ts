import { loadCatalogue } from "@/lib/data";

export const dynamic = "force-dynamic";

/** Prix et stocks à jour pour le panier. Données publiques, déjà visibles en boutique. */
export async function GET() {
  return Response.json(await loadCatalogue(), { headers: { "Cache-Control": "no-store" } });
}
