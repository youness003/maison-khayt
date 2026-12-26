import { createHmac } from "node:crypto";

import { sql } from "drizzle-orm";

import type { Db } from "@/db";
import { rateLimits } from "@/db/schema";

export const LIMITS = {
  login: { max: 5, windowSeconds: 15 * 60 },
  order: { max: 10, windowSeconds: 60 * 60 },
  tracking: { max: 15, windowSeconds: 15 * 60 },
} as const;

export type LimitedAction = keyof typeof LIMITS;

function limitKey(action: LimitedAction, ip: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET est absente.");
  return `${action}:${createHmac("sha256", secret).update(ip).digest("base64url")}`;
}

/** Compte une tentative et dit si elle est permise. Une seule requête, donc atomique. */
export async function consumeLimit(db: Db, action: LimitedAction, ip: string) {
  const { max, windowSeconds } = LIMITS[action];
  const next = sql`now() + make_interval(secs => ${windowSeconds})`;
  const [row] = await db
    .insert(rateLimits)
    .values({ key: limitKey(action, ip), count: 1, resetAt: next })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${rateLimits.resetAt} <= now() then 1 else ${rateLimits.count} + 1 end`,
        resetAt: sql`case when ${rateLimits.resetAt} <= now() then ${next} else ${rateLimits.resetAt} end`,
      },
    })
    .returning({ count: rateLimits.count });
  return row.count <= max;
}
