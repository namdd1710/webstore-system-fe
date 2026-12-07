'use client';

import { z } from 'zod';
import { authRequest } from './auth-api';

const count = z
  .number()
  .finite()
  .nonnegative()
  .nullish()
  .transform((value) => value ?? 0);
const dashboardStatsSchema = z.object({
  themes: count,
  newLeads: count,
  contacts: count,
});

export async function getDashboardStats(signal?: AbortSignal) {
  return dashboardStatsSchema.parse(
    await authRequest<unknown>('/admin/dashboard/stats', { signal }),
  );
}
