import { createDb } from "../src/db";
import { products, variants } from "../src/db/schema";
import { seedCatalogue } from "../src/db/seed";
import { targetDatabaseUrl } from "./env";

async function main() {
  const { db, pool } = createDb(targetDatabaseUrl());
  await seedCatalogue(db);
  const [p, v] = await Promise.all([db.$count(products), db.$count(variants)]);
  await pool.end();
  console.log(`Catalogue prêt : ${p} produits, ${v} tailles.`);
}

main().catch((error: Error) => {
  console.error("Échec du remplissage :", error.message);
  process.exit(1);
});
