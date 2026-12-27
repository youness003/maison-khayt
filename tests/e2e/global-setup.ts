import { openTestDb, prepareSchema, resetTestDb } from "../test-db";

export default async function globalSetup() {
  const { db, pool } = openTestDb("E2E_DATABASE_URL");
  await prepareSchema(db);
  await resetTestDb(db);
  await pool.end();
}
