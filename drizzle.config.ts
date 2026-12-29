import { config as loadEnv } from "dotenv";
import { defineConfig } from "drizzle-kit";

// Load Next.js `.env.local` first, then fall back to `.env`
loadEnv({ path: ".env.local" });
loadEnv();

export default defineConfig({
  schema: "./src/db/schema/index.ts",
  out: "./src/db/migrations",
  dialect: "postgresql",
  // Day-1 Guardrail #1: Isolate custom tables inside the `commerce` schema
  // so Payload CMS 3.0 can later mount cleanly in `cms` (Option E upgrade).
  schemaFilter: ["commerce"],
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "",
  },
  verbose: true,
  strict: true,
});
