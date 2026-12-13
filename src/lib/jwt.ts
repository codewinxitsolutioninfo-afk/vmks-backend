import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import type { Role } from "./permissions.js";

export interface TokenUser { id: string; name: string; role: Role; centerId: string | null }

export const COOKIE_NAME = "vm_token";
const TTL_SECONDS = 60 * 60 * 12; // 12-hour shift

export const signToken = (u: TokenUser) => jwt.sign(u, env.JWT_SECRET, { expiresIn: TTL_SECONDS });
export const verifyToken = (token: string) => jwt.verify(token, env.JWT_SECRET) as TokenUser & { exp: number };

// Different domains (e.g. frontend on *.vercel.app) need SameSite=None + Secure, otherwise the browser drops the cookie.
const sameSite = env.COOKIE_SAMESITE ?? (env.isProd && !env.COOKIE_DOMAIN ? "none" : "lax");

export const cookieOptions = () => ({
  httpOnly: true,
  secure: env.isProd || sameSite === "none",
  sameSite,
  domain: env.COOKIE_DOMAIN || undefined,
  maxAge: TTL_SECONDS * 1000,
  path: "/",
});
