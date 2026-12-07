import { z } from 'zod';

export const settingsFormSchema = z.object({
  siteName: z.string().trim().min(1, 'Vui lòng nhập tên website.').max(120, 'Tối đa 120 ký tự.'),
  hotline: z
    .string()
    .trim()
    .max(80, 'Tối đa 80 ký tự.')
    .refine(
      (value) => value === '' || (/^\+?[\d\s().-]+$/.test(value) && /\d/.test(value)),
      'Vui lòng nhập số hotline hợp lệ.',
    ),
  email: z
    .string()
    .trim()
    .max(254, 'Email quá dài.')
    .refine(
      (value) => value === '' || z.string().email().safeParse(value).success,
      'Email chưa đúng định dạng.',
    ),
});
