import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      $lib: fileURLToPath(new URL("./src/lib", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      reportsDirectory: "coverage",
      // Unit coverage targets the framework-free domain core. UI components
      // are exercised by the production smoke tests instead.
      include: [
        "src/lib/money.ts",
        "src/lib/ledger.ts",
        "src/lib/settlement.ts",
        "src/lib/format.ts",
        "src/lib/names.ts",
        "src/lib/upi.ts",
        "src/lib/validation.ts",
        "src/lib/server/api.ts",
        "src/lib/server/expense.ts",
      ],
    },
  },
});
