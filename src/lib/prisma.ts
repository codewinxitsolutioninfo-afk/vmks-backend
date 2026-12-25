import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../generated/prisma/client.js";
import { env } from "../config/env.js";
import { currentCenterId } from "./tenant.js";

/** Raw client: no centre filter. Use ONLY for login, signup and the Super Admin platform pages. */
export const prismaBase = new PrismaClient({ adapter: new PrismaMariaDb(env.DATABASE_URL) });

/** Tables that belong to a centre. Every query on them is limited to the signed-in user's centre. */
const TENANT_MODELS = new Set([
  "User", "Patient", "Assessment", "Ward", "Bed", "Admission", "TreatmentPlan", "CounsellingSession", "DailyNote",
  "Medicine", "MedicineStock", "Prescription", "DoseGiven", "Invoice", "Payment", "FollowUp", "FamilyVisit", "Consent", "Setting",
  "PatientFile", "PatientIdentity",
]);

type AnyArgs = Record<string, unknown> & { where?: object; data?: unknown; create?: object };

/**
 * Tenant-safe client used by all centre modules.
 * - reads/updates/deletes/counts get `where: { centerId }` added
 * - creates get `centerId` filled in
 * So one centre can never read or change another centre's data, even if a route forgets to filter.
 */
export const prisma = prismaBase.$extends({
  name: "tenant-isolation",
  query: {
    $allModels: {
      async $allOperations({ model, operation, args, query }) {
        if (!TENANT_MODELS.has(model)) return query(args);
        const centerId = currentCenterId();
        const a = { ...(args as AnyArgs) };
        switch (operation) {
          case "create":
            a.data = { ...(a.data as object), centerId };
            break;
          case "createMany":
            a.data = Array.isArray(a.data) ? a.data.map((d) => ({ ...d, centerId })) : { ...(a.data as object), centerId };
            break;
          case "upsert":
            a.where = { ...a.where, centerId };
            a.create = { ...a.create, centerId };
            break;
          default: // findUnique/First/Many, update(Many), delete(Many), count, aggregate, groupBy
            a.where = { ...a.where, centerId };
        }
        return query(a as typeof args);
      },
    },
  },
});
