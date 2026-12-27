import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";

import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";

import { createDb, type Db } from "../src/db";
import { seedCatalogue } from "../src/db/seed";

const read = (file: string) =>
  existsSync(file) ? parseEnv(readFileSync(file, "utf8")) : {};

/** Base réservée aux tests. Refuse de démarrer si c'est aussi celle de dev ou de production. */
export function testDatabaseUrl(name: "TEST_DATABASE_URL" | "E2E_DATABASE_URL" = "TEST_DATABASE_URL") {
  const url = process.env[name] ?? read(".env.test.local")[name];
  if (!url) throw new Error(`${name} est absente (.env.test.local).`);
  const local = read(".env.local");
  for (const other of [local.DATABASE_URL, local.PROD_DATABASE_URL]) {
    if (other && new URL(other).host === new URL(url).host) {
      throw new Error("La base de test est aussi une base réelle : tests refusés.");
    }
  }
  return url;
}

export function openTestDb(name?: Parameters<typeof testDatabaseUrl>[0]) {
  return createDb(testDatabaseUrl(name));
}

export async function prepareSchema(db: Db) {
  await migrate(db, { migrationsFolder: "drizzle" });
}

export async function resetTestDb(db: Db) {
  await db.execute(
    sql`truncate order_items, orders, variants, products, rate_limits restart identity cascade`,
  );
  await seedCatalogue(db);
}
