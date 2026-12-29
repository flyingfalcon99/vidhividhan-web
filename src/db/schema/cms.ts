import { boolean, jsonb, text, timestamp } from "drizzle-orm/pg-core";
import { commerceSchema } from "./auth";

/**
 * Lightweight Option-A CMS table inside `commerce` schema.
 * Accessed strictly through `src/modules/cms/cms.service.ts` so upgrading
 * to Payload CMS 3.0 (Option E) requires swapping only the service adapter.
 */
export const cmsPage = commerceSchema.table("cms_page", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  metaTitle: text("meta_title"),
  metaDescription: text("meta_description"),
  blocks: jsonb("blocks").$type<unknown[]>().notNull().default([]),
  published: boolean("published").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
