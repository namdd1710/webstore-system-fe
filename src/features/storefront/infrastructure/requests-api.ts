import { z } from 'zod';
import { apiRequest } from '@/shared/infrastructure/http/api-client';
import { unwrapData } from '@/features/catalog/infrastructure/public-api';

export interface OrderRequestInput {
  customer: { name: string; email: string; phone: string; company?: string };
  themeId?: string | null;
  budget?: number;
  timeline?: string;
  message: string;
  source: 'theme_detail';
}
export interface ContactRequestInput {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}
const receiptSchema = z.object({
  code: z.string().trim().min(1).optional(),
  _id: z.string().optional(),
});
const orderReceiptSchema = receiptSchema.required({ code: true });

async function submitRequest(path: string, input: OrderRequestInput | ContactRequestInput) {
  const response = await apiRequest<unknown>(path, { method: 'POST', body: JSON.stringify(input) });
  return unwrapData(response) ?? {};
}
export const createOrderRequest = async (input: OrderRequestInput) =>
  orderReceiptSchema.parse(await submitRequest('/order-requests', input));
export const createContactRequest = async (input: ContactRequestInput) =>
  receiptSchema.parse(await submitRequest('/contact-requests', input));
