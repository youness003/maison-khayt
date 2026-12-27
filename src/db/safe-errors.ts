import { PgPreparedQuery } from "drizzle-orm/pg-core";

/**
 * Drizzle recopie les valeurs de la requête dans le message de ses erreurs, et
 * Postgres en cite parfois dans les siennes. Une base en panne écrirait donc dans les
 * journaux un jeton de commande, un nom ou un téléphone. On ne garde que le texte SQL,
 * où les valeurs sont remplacées par $1, $2…, et le code d’erreur.
 */
export class DatabaseError extends Error {
  readonly code: string | undefined;

  constructor(query: string, cause: unknown) {
    const code = (cause as { code?: unknown } | null)?.code;
    super(`Requête refusée (${typeof code === "string" ? code : "sans code"}) : ${query}`);
    this.name = "DatabaseError";
    this.code = typeof code === "string" ? code : undefined;
  }
}

type QueryRunner = {
  queryWithCache<T>(sql: string, params: unknown[], run: () => Promise<T>): Promise<T>;
};
const done = Symbol.for("khayt.erreurs-sans-valeurs");

/** Toutes les requêtes de Drizzle passent par cette méthode, transactions comprises. */
export function hideValuesInErrors() {
  const prototype = PgPreparedQuery.prototype as unknown as QueryRunner & { [done]?: true };
  if (prototype[done]) return;
  if (typeof prototype.queryWithCache !== "function") {
    throw new Error("Drizzle a changé : revoir src/db/safe-errors.ts.");
  }
  const original = prototype.queryWithCache;
  prototype.queryWithCache = async function (sql, params, run) {
    try {
      return await original.call(this, sql, params, run) as Awaited<ReturnType<typeof run>>;
    } catch (error) {
      throw new DatabaseError(sql, (error as { cause?: unknown }).cause ?? error);
    }
  };
  prototype[done] = true;
}
