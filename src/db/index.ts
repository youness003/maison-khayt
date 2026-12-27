import { attachDatabasePool } from "@vercel/functions";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import { hideValuesInErrors } from "./safe-errors";
import * as schema from "./schema";

hideValuesInErrors();

/**
 * `pg` (TCP) plutôt que le pilote HTTP de Neon : la commande a besoin d’une vraie
 * transaction interactive, avec verrou de ligne et ROLLBACK.
 */
export function createDb(connectionString: string) {
  const url = new URL(connectionString);
  // « require » est ambigu dans pg : on exige explicitement un certificat valide.
  url.searchParams.set("sslmode", "verify-full");
  url.searchParams.delete("channel_binding");
  const pool = new Pool({
    connectionString: url.toString(),
    max: 10,
    idleTimeoutMillis: 5_000,
    connectionTimeoutMillis: 10_000,
  });
  return { pool, db: drizzle(pool, { schema }) };
}

export type Db = NodePgDatabase<typeof schema>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

const globalForDb = globalThis as unknown as { __khaytDb?: Db };

export function getDb(): Db {
  if (!globalForDb.__khaytDb) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL est absente.");
    const { pool, db } = createDb(connectionString);
    pool.on("error", () => console.error("[db] connexion inactive interrompue"));
    attachDatabasePool(pool);
    globalForDb.__khaytDb = db;
  }
  return globalForDb.__khaytDb;
}
