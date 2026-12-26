import { existsSync } from "node:fs";

/** Choisit la base visée par un script : dev par défaut, production avec --prod. */
export function targetDatabaseUrl() {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  const prod = process.argv.includes("--prod");
  const name = prod ? "PROD_DATABASE_URL" : "DATABASE_URL";
  const url = process.env[name];
  if (!url) {
    console.error(`${name} est absente de .env.local.`);
    process.exit(1);
  }
  console.log(`Base visée : ${prod ? "PRODUCTION" : "développement"}`);
  return url;
}
