import { loadEnvConfig } from "@next/env";
import { defineConfig } from "prisma/config";

// Load .env.local / .env the same way Next.js does.
loadEnvConfig(process.cwd());

// Migrations need a direct (non-pooled) connection. Derive it from the pooled
// DATABASE_URL when DIRECT_URL is not set.
const pooled = process.env.DATABASE_URL ?? "";
const direct = process.env.DIRECT_URL ?? pooled.replace("-pooler.", ".");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: direct },
});
