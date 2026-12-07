'use client';

import { z } from 'zod';
import { authRequest } from './auth-api';

const actorSchema = z.union([
  z.string(),
  z.object({
    _id: z.string().optional(),
    id: z.string().optional(),
    name: z.string().nullish(),
    email: z.string().nullish(),
  }),
]);

const auditLogSchema = z.object({
  _id: z.string().optional(),
  id: z.string().optional(),
  userId: actorSchema.nullish(),
  action: z.string().min(1),
  resource: z.string().min(1),
  resourceId: z.string().nullish(),
  changes: z.unknown().optional(),
  ipAddress: z.string().nullish(),
  createdAt: z.string().datetime({ offset: true }),
});

const paginationSchema = z.object({
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative().optional(),
});

const auditLogListSchema = z.union([
  z.object({
    items: z.array(auditLogSchema),
    pagination: paginationSchema.nullish(),
  }),
  z.array(auditLogSchema).transform((items) => ({ items, pagination: undefined })),
]);

export type AuditLog = z.infer<typeof auditLogSchema>;

export async function getAuditLogs(page: number, signal?: AbortSignal) {
  return auditLogListSchema.parse(
    await authRequest<unknown>(`/admin/audit-logs?page=${page}&limit=20`, { signal }),
  );
}
