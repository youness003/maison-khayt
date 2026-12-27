import { inspect } from "node:util";

import { eq, sql } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";

import { createDb, type Db } from "@/db";
import { orders } from "@/db/schema";

import { openTestDb } from "../test-db";

const live = openTestDb();
const down = createDb("postgresql://personne:rien@127.0.0.1:9/absente");
afterAll(() => Promise.all([live.pool.end(), down.pool.end()]));

const SECRET = "jeton-qui-ne-doit-pas-sortir";
const failure = (run: Promise<unknown>) => run.then(() => expect.unreachable(), (error: unknown) => error);

describe("erreurs de base de données", () => {
  const read = (db: Db) => db.query.orders.findFirst({ where: eq(orders.token, SECRET) });

  it("base injoignable : le code reste, la valeur cherchée non", async () => {
    const error = await failure(read(down.db));
    expect(inspect(error, { depth: 10, showHidden: true })).not.toContain(SECRET);
    expect(error).toMatchObject({ name: "DatabaseError", code: "ECONNREFUSED" });
  });

  it("valeur citée par Postgres lui-même, y compris dans une transaction", async () => {
    const error = await failure(live.db.transaction((tx) => tx.execute(sql`select ${SECRET}::uuid`)));
    expect(inspect(error, { depth: 10, showHidden: true })).not.toContain(SECRET);
    expect(error).toMatchObject({ code: "22P02" });
  });
});
