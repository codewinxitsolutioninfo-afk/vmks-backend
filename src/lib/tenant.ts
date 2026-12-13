// Which centre the current request belongs to. Set once in requireAuth, read by the Prisma extension.
import { AsyncLocalStorage } from "node:async_hooks";
import { HttpError } from "../middleware/error.js";

export interface TenantContext { centerId: string | null; userId?: string }
export const tenantStore = new AsyncLocalStorage<TenantContext>();

export function currentCenterId(): string {
  const id = tenantStore.getStore()?.centerId;
  if (!id) throw new HttpError(400, "No centre selected for this request");
  return id;
}

export const optionalCenterId = () => tenantStore.getStore()?.centerId ?? null;

/** Run code as one centre (used by signup and scripts). */
export const runAsCenter = <T>(centerId: string, fn: () => T) => tenantStore.run({ centerId }, fn);

/** `{ centerId }` of the current request, for typed creates (the Prisma extension also enforces it). */
export const tenant = () => ({ centerId: currentCenterId() });
