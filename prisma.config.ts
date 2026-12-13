import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  // Fallback lets `prisma generate` run on Vercel/CI before DATABASE_URL is set.
  datasource: { url: process.env.DATABASE_URL ?? "mysql://user:pass@localhost:3306/vyasan_mukti" },
});
