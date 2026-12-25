import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  PORT: z.coerce.number().default(4000),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
  FRONTEND_URL: z.string().default("http://localhost:3000"),
  // Encrypts Aadhaar numbers. If empty, JWT_SECRET is used. Never change it later, or saved numbers can't be read.
  AADHAAR_KEY: z.preprocess((v) => (v === "" ? undefined : v), z.string().min(32).optional()),
  COOKIE_DOMAIN: z.string().optional(),
  // "lax" when frontend and backend share one domain (app.x.com + api.x.com); "none" when they are on different domains (e.g. *.vercel.app)
  COOKIE_SAMESITE: z.preprocess((v) => (v === "" ? undefined : v), z.enum(["lax", "none", "strict"]).optional()),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment variables:", z.flattenError(parsed.error).fieldErrors);
  process.exit(1);
}

export const env = {
  ...parsed.data,
  FRONTEND_ORIGINS: parsed.data.FRONTEND_URL.split(",").map((s) => s.trim()).filter(Boolean),
  isProd: parsed.data.NODE_ENV === "production",
};
