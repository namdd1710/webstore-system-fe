'use client';

import { z } from 'zod';
import {
  CONTACT_REQUEST_STATUSES,
  ORDER_REQUEST_STATUSES,
  requestFormSchema,
  type RequestKind,
  type RequestStatus,
  type RequestUpdateValues,
} from '../application/request-form-schemas';
import { authRequest } from './auth-api';

const commonFields = {
  _id: z.string().min(1).optional(),
  id: z.string().min(1).optional(),
  adminNote: z.string().nullish(),
  createdAt: z.string(),
  updatedAt: z.string().nullish(),
};
const hasId = (value: { _id?: string; id?: string }) => Boolean(value._id || value.id);
const entityId = (value: { _id?: string; id?: string }) => (value._id || value.id)!;

const orderRequestSchema = z
  .object({
    ...commonFields,
    code: z.string(),
    customer: z.object({
      name: z.string(),
      email: z.string(),
      phone: z.string(),
      company: z.string().nullish(),
      address: z.string().nullish(),
      note: z.string().nullish(),
    }),
    themeId: z.string().nullish(),
    themeName: z.string().nullish(),
    themeSlug: z.string().nullish(),
    budget: z.number().nonnegative().nullish(),
    timeline: z.string().nullish(),
    message: z.string().nullish(),
    status: z.enum(ORDER_REQUEST_STATUSES),
    assignedToId: z.string().nullish(),
    contactedAt: z.string().nullish(),
    quotedAt: z.string().nullish(),
    convertedAt: z.string().nullish(),
    rejectedAt: z.string().nullish(),
    source: z.string().nullish(),
  })
  .refine(hasId, 'Order request is missing its ID')
  .transform((value) => ({
    ...value,
    kind: 'order' as const,
    id: entityId(value),
    adminNote: value.adminNote ?? '',
  }));

const contactRequestSchema = z
  .object({
    ...commonFields,
    name: z.string(),
    email: z.string(),
    phone: z.string().nullish(),
    subject: z.string().nullish(),
    message: z.string(),
    status: z.enum(CONTACT_REQUEST_STATUSES),
  })
  .refine(hasId, 'Contact request is missing its ID')
  .transform((value) => ({
    ...value,
    kind: 'contact' as const,
    id: entityId(value),
    adminNote: value.adminNote ?? '',
  }));

const paginationSchema = z.object({
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});
const orderPageSchema = z.object({
  items: z.array(orderRequestSchema),
  pagination: paginationSchema,
});
const contactPageSchema = z.object({
  items: z.array(contactRequestSchema),
  pagination: paginationSchema,
});

export type AdminOrderRequest = z.infer<typeof orderRequestSchema>;
export type AdminContactRequest = z.infer<typeof contactRequestSchema>;
export type AdminRequest = AdminOrderRequest | AdminContactRequest;
export interface RequestFilters {
  page: number;
  status: RequestStatus | '';
  search: string;
}

function requestPath(kind: RequestKind) {
  return `/admin/${kind === 'order' ? 'order-requests' : 'contact-requests'}`;
}

export async function getAdminRequests(
  kind: RequestKind,
  filters: RequestFilters,
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({ page: String(filters.page), limit: '10' });
  if (filters.status) params.set('status', filters.status);
  if (filters.search) params.set('search', filters.search);
  const response = await authRequest<unknown>(`${requestPath(kind)}?${params}`, { signal });
  return kind === 'order' ? orderPageSchema.parse(response) : contactPageSchema.parse(response);
}

export async function getAdminOrderRequest(id: string, signal?: AbortSignal) {
  return orderRequestSchema.parse(
    await authRequest<unknown>(`${requestPath('order')}/${encodeURIComponent(id)}`, { signal }),
  );
}

export async function updateAdminRequest(request: AdminRequest, values: RequestUpdateValues) {
  const payload = requestFormSchema(request.kind, request.status).parse(values);
  await authRequest<unknown>(`${requestPath(request.kind)}/${encodeURIComponent(request.id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminOrderRequest(id: string) {
  await authRequest<unknown>(`${requestPath('order')}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
