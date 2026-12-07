'use client';

import { z } from 'zod';
import { authRequest } from './auth-api';

const settingKeys = ['siteName', 'hotline', 'email'] as const;
const settingListSchema = z.array(z.object({ key: z.string(), value: z.unknown() }));
const text = z
  .string()
  .nullish()
  .transform((value) => value ?? '');
const siteSettingsSchema = z.object({ siteName: text, hotline: text, email: text });

export type SiteSettings = z.infer<typeof siteSettingsSchema>;

export async function getAdminSettings(signal?: AbortSignal): Promise<SiteSettings> {
  const settings = settingListSchema.parse(
    await authRequest<unknown>('/admin/settings', { signal }),
  );
  return siteSettingsSchema.parse(
    Object.fromEntries(settings.map(({ key, value }) => [key, value])),
  );
}

export async function saveSiteSettings(values: SiteSettings): Promise<void> {
  await authRequest<unknown>('/admin/settings', {
    method: 'PATCH',
    body: JSON.stringify({
      settings: settingKeys.map((key) => ({ key, value: values[key], group: 'public' })),
    }),
  });
}
