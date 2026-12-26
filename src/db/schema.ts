import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

export const SIZES = ["S", "M", "L", "XL"] as const;
export type Size = (typeof SIZES)[number];

export const CATEGORIES = ["Tailleur", "Manteaux", "Robes"] as const;
export type Category = (typeof CATEGORIES)[number];

export const ORDER_STATUSES = [
  "nouvelle",
  "confirmee",
  "expediee",
  "livree",
  "annulee",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const orderStatus = pgEnum("order_status", ORDER_STATUSES);
export const sizeEnum = pgEnum("size", SIZES);

const createdAt = timestamp("created_at", { withTimezone: true })
  .notNull()
  .defaultNow();

export const products = pgTable(
  "products",
  {
    id: serial("id").primaryKey(),
    /** Index du vêtement (0 à 7) dans les planches photo : voir lib/garments.ts. */
    garment: smallint("garment").notNull().unique(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    category: text("category", { enum: CATEGORIES }).notNull(),
    color: text("color").notNull(),
    description: text("description").notNull(),
    /** Tous les montants sont en centimes de dirham. */
    priceCents: integer("price_cents").notNull(),
    visible: boolean("visible").notNull().default(true),
    createdAt,
  },
  (t) => [check("products_price_positive", sql`${t.priceCents} > 0`)],
);

export const variants = pgTable(
  "variants",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    size: sizeEnum("size").notNull(),
    stock: integer("stock").notNull().default(0),
  },
  (t) => [
    unique("variants_product_size").on(t.productId, t.size),
    // Dernier rempart : même un bug applicatif ne peut pas vendre à découvert.
    check("variants_stock_not_negative", sql`${t.stock} >= 0`),
  ],
);

export const orders = pgTable(
  "orders",
  {
    id: serial("id").primaryKey(),
    reference: text("reference").notNull().unique(),
    /** 256 bits aléatoires : seul moyen d'ouvrir la page de confirmation. */
    token: text("token").notNull().unique(),
    idempotencyKey: uuid("idempotency_key").notNull().unique(),
    status: orderStatus("status").notNull().default("nouvelle"),
    fullName: text("full_name").notNull(),
    phone: text("phone").notNull(),
    city: text("city").notNull(),
    address: text("address").notNull(),
    note: text("note"),
    subtotalCents: integer("subtotal_cents").notNull(),
    shippingCents: integer("shipping_cents").notNull(),
    totalCents: integer("total_cents").notNull(),
    /** Vrai dès que les pièces sont revenues en stock (annulation ou remise à zéro). */
    stockReturned: boolean("stock_returned").notNull().default(false),
    createdAt,
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("orders_created_at").on(t.createdAt),
    index("orders_status").on(t.status),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    variantId: integer("variant_id").references(() => variants.id, {
      onDelete: "set null",
    }),
    /** Copies faites à l'achat : modifier le catalogue ne réécrit pas l'historique. */
    productName: text("product_name").notNull(),
    garment: smallint("garment").notNull(),
    size: sizeEnum("size").notNull(),
    unitPriceCents: integer("unit_price_cents").notNull(),
    quantity: integer("quantity").notNull(),
  },
  (t) => [
    index("order_items_order").on(t.orderId),
    check("order_items_quantity_positive", sql`${t.quantity} > 0`),
  ],
);

export const rateLimits = pgTable("rate_limits", {
  /** Action + empreinte HMAC de l'IP : l'adresse elle-même n'est jamais stockée. */
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});
