import { z } from 'zod';
import { apiRequest } from '@/shared/infrastructure/http/api-client';
import { unwrapData } from '@/features/catalog/infrastructure/public-api';

const settingsSchema = z.object({
  siteName: z.string().nullish(),
  siteDescription: z.string().nullish(),
  hotline: z.string().nullish(),
  email: z.string().nullish(),
  address: z.string().nullish(),
  workingHours: z.string().nullish(),
});
export type PublicSettings = z.infer<typeof settingsSchema>;
export async function getPublicSettings(signal?: AbortSignal) {
  const value = unwrapData(await apiRequest<unknown>('/settings/public', { signal }));
  if (Array.isArray(value)) {
    const settings = z.array(z.object({ key: z.string(), value: z.unknown() })).parse(value);
    return settingsSchema.parse(Object.fromEntries(settings.map(({ key, value }) => [key, value])));
  }
  return settingsSchema.parse(value);
}
