'use client';

import { z } from 'zod';
import { authRequest } from '@/lib/auth-api';

const idFields = { _id: z.string().min(1).optional(), id: z.string().min(1).optional() };
const hasId = (value: { _id?: string; id?: string }) => Boolean(value._id || value.id);
const entityId = (value: { _id?: string; id?: string }) => (value._id || value.id)!;

const permissionSchema = z
  .object({
    ...idFields,
    name: z.string(),
    slug: z.string(),
    group: z.string(),
    description: z.string().optional(),
    order: z.number().optional(),
    isSystem: z.boolean().optional(),
  })
  .refine(hasId, 'Permission is missing its ID')
  .transform((permission) => ({ ...permission, id: entityId(permission) }));

const permissionReferenceSchema = z.union([
  z.string().min(1),
  z.object(idFields).refine(hasId, 'Permission reference is missing its ID').transform(entityId),
]);

const roleSchema = z
  .object({
    ...idFields,
    name: z.string(),
    slug: z.string(),
    description: z.string().optional(),
    permissionIds: z.array(permissionReferenceSchema),
    isSystem: z.boolean().optional(),
    userCount: z.number().optional(),
  })
  .refine(hasId, 'Role is missing its ID')
  .transform((role) => ({
    ...role,
    id: entityId(role),
    permissionIds: [...new Set(role.permissionIds)],
  }));

export type Permission = z.infer<typeof permissionSchema>;
export type Role = z.infer<typeof roleSchema>;

const roleListSchema = z.union([
  z.array(roleSchema),
  z.object({ items: z.array(roleSchema) }).transform(({ items }) => items),
]);

const permissionListSchema = z.union([
  z.array(permissionSchema),
  z.object({ items: z.array(permissionSchema) }).transform(({ items }) => items),
  z.record(z.array(permissionSchema)).transform((groups) => Object.values(groups).flat()),
]);

export async function getRoles(signal?: AbortSignal): Promise<Role[]> {
  return roleListSchema.parse(await authRequest<unknown>('/admin/roles', { signal }));
}

export async function getRole(id: string, signal?: AbortSignal): Promise<Role> {
  return roleSchema.parse(
    await authRequest<unknown>(`/admin/roles/${encodeURIComponent(id)}`, { signal }),
  );
}

export async function getPermissions(signal?: AbortSignal): Promise<Permission[]> {
  const permissions = permissionListSchema.parse(
    await authRequest<unknown>('/admin/permissions', { signal }),
  );
  return permissions.sort(
    (left, right) =>
      left.group.localeCompare(right.group, 'vi') ||
      (left.order ?? 0) - (right.order ?? 0) ||
      left.name.localeCompare(right.name, 'vi'),
  );
}

export async function updateRolePermissions(id: string, permissionIds: string[]): Promise<void> {
  await authRequest<unknown>(`/admin/roles/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ permissionIds }),
  });
}
