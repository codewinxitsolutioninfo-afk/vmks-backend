import { readFile } from "node:fs/promises";
import { prismaBase } from "./prisma.js";

const MIGRATION = new URL("../../prisma/migrations/20261225120000_patient_files/migration.sql", import.meta.url);

/**
 * Creates the tables for patient files and Aadhaar numbers if they are missing, so a redeploy on Hostinger
 * needs no phpMyAdmin step. Runs the migration file itself, which is safe to run again (IF NOT EXISTS).
 * If it fails, the rest of the app still works; only photo, consent form and Aadhaar saving will not.
 */
export async function ensurePatientFileTables() {
  try {
    const sql = (await readFile(MIGRATION, "utf8")).replace(/^--.*$/gm, "");
    for (const statement of sql.split(";").map((s) => s.trim()).filter(Boolean)) await prismaBase.$executeRawUnsafe(statement);
  } catch (e) {
    console.error("Could not create the patient file tables", e);
  }
}
