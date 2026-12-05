import { z } from 'zod';
import { apiRequest } from '@/shared/infrastructure/http/api-client';
import { unwrapData } from '@/features/catalog/infrastructure/public-api';

export interface OrderRequestInput {
  customer: { name: string; email: string; phone: string; company?: string };
  themeId: string;
  themeName: string;
  themeSlug: string;
  budget?: number;
  timeline?: string;
  message?: string;
  source: 'theme_detail';
}
export interface ContactRequestInput {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}
const receiptSchema = z.object({ code: z.string().optional(), _id: z.string().optional() });
async function submitRequest(path: string, input: OrderRequestInput | ContactRequestInput) {
  const response = await apiRequest<unknown>(path, { method: 'POST', body: JSON.stringify(input) });
  return receiptSchema.parse(unwrapData(response) ?? {});
}
export const createOrderRequest = (input: OrderRequestInput) =>
  submitRequest('/order-requests', input);
export const createContactRequest = (input: ContactRequestInput) =>
  submitRequest('/contact-requests', input);
