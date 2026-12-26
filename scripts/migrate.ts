import { migrate } from "drizzle-orm/node-postgres/migrator";

import { createDb } from "../src/db";
import { targetDatabaseUrl } from "./env";

async function main() {
  const { db, pool } = createDb(targetDatabaseUrl());
  await migrate(db, { migrationsFolder: "drizzle" });
  await pool.end();
  console.log("Migrations appliquées.");
}

main().catch((error: Error) => {
  console.error("Échec de la migration :", error.message);
  process.exit(1);
});
