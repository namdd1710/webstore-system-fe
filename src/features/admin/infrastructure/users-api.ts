'use client';

import { z } from 'zod';
import type { UserFormValues } from '../application/user-form-schema';
import { authRequest } from './auth-api';

const identity = { _id: z.string().min(1).optional(), id: z.string().min(1).optional() };
const hasId = (value: { _id?: string; id?: string }) => Boolean(value._id || value.id);
const entityId = (value: { _id?: string; id?: string }) => (value._id || value.id)!;

const roleReference = z.union([
  z.string().min(1),
  z.object({ ...identity, name: z.string().optional() }).refine(hasId),
]);
const userSchema = z
  .object({
    ...identity,
    email: z.string(),
    name: z.string(),
    status: z.enum(['active', 'banned']),
    roleIds: z.array(roleReference),
  })
  .refine(hasId, 'User is missing its ID')
  .transform((user) => ({
    ...user,
    id: entityId(user),
    roleIds: [
      ...new Set(user.roleIds.map((role) => (typeof role === 'string' ? role : entityId(role)))),
    ],
    roleNames: Object.fromEntries(
      user.roleIds.flatMap((role) =>
        typeof role !== 'string' && role.name ? [[entityId(role), role.name]] : [],
      ),
    ) as Record<string, string>,
  }));
const userListSchema = z.union([
  z.array(userSchema),
  z.object({ items: z.array(userSchema) }).transform(({ items }) => items),
]);

export type AdminUser = z.infer<typeof userSchema>;

export async function getAdminUsers(signal?: AbortSignal): Promise<AdminUser[]> {
  return userListSchema.parse(await authRequest<unknown>('/admin/users', { signal }));
}

export async function saveUser(id: string | undefined, values: UserFormValues): Promise<void> {
  const { password, ...fields } = values;
  await authRequest<unknown>(id ? `/admin/users/${encodeURIComponent(id)}` : '/admin/users', {
    method: id ? 'PATCH' : 'POST',
    body: JSON.stringify({
      ...fields,
      roleIds: [...new Set(fields.roleIds)],
      ...(password ? { password } : {}),
    }),
  });
}

export async function deleteUser(id: string): Promise<void> {
  await authRequest<unknown>(`/admin/users/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
