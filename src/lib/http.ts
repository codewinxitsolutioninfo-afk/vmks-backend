import type { Request } from "express";
import { z } from "zod";

/** Route param as a string (Express 5 types allow string | string[]). */
export const param = (req: Request, name: string) => String(req.params[name]);

export const listQuery = z.object({
  q: z.string().optional(),
  status: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(50),
});

export const paging = (page: number, pageSize: number) => ({ skip: (page - 1) * pageSize, take: pageSize });
export const date = z.coerce.date();
