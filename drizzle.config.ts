import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";
import { installLocalDnsFix } from "./src/lib/dns-fix";

loadEnvConfig(process.cwd());
installLocalDnsFix();

export default defineConfig({
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "",
  },
  verbose: true,
  strict: false,
});
