import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { env } from "../config/env.js";

// AES-256-GCM. Stored as base64 of: 12-byte iv + 16-byte tag + encrypted number.
const key = Buffer.from(hkdfSync("sha256", env.AADHAAR_KEY ?? env.JWT_SECRET, "", "vyasan-mukti-aadhaar", 32));

export function encryptAadhaar(aadhaar: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(aadhaar, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), enc]).toString("base64");
}

export function decryptAadhaar(stored: string) {
  const buf = Buffer.from(stored, "base64");
  const decipher = createDecipheriv("aes-256-gcm", key, buf.subarray(0, 12));
  decipher.setAuthTag(buf.subarray(12, 28));
  return Buffer.concat([decipher.update(buf.subarray(28)), decipher.final()]).toString("utf8");
}
