import { prismaBase } from "./prisma.js";
import { optionalCenterId } from "./tenant.js";

/** Record who did what (and in which centre). Never blocks the request if logging fails. */
export async function audit(userId: string, action: "CREATE" | "UPDATE" | "DELETE" | "VIEW" | "LOGIN" | "LOGOUT", entity: string, entityId?: string, meta?: unknown) {
  try {
    await prismaBase.auditLog.create({ data: { userId, centerId: optionalCenterId(), action, entity, entityId, meta: meta === undefined ? undefined : (meta as object) } });
  } catch (e) {
    console.error("audit log failed", e);
  }
}
