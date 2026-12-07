import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";
import { installLocalDnsFix } from "./src/lib/server/dns-fix";

config({ path: ".env.local" });
installLocalDnsFix();

export default defineConfig({
  schema: "./src/lib/server/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "",
  },
  verbose: true,
  strict: false,
});
