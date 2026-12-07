import { z } from 'zod';

const name = z
  .string()
  .trim()
  .min(2, 'Vui lòng nhập ít nhất 2 ký tự.')
  .max(100, 'Tối đa 100 ký tự.');
const email = z.string().trim().email('Email chưa đúng định dạng.').max(254, 'Email quá dài.');
const phone = z
  .string()
  .trim()
  .refine(
    (value) =>
      /^\+?[\d\s().-]+$/.test(value) &&
      value.replace(/\D/g, '').length >= 9 &&
      value.replace(/\D/g, '').length <= 15,
    'Vui lòng nhập số điện thoại hợp lệ (9–15 chữ số).',
  );
const honeypot = z.string().max(0);

export const orderFormSchema = z.object({
  name,
  email,
  phone,
  company: z.string().trim().max(160, 'Tối đa 160 ký tự.'),
  budget: z
    .string()
    .trim()
    .refine(
      (value) =>
        value === '' ||
        (/^\d+$/.test(value) && Number(value) > 0 && Number(value) <= 1_000_000_000_000),
      'Nhập ngân sách bằng số nguyên dương hợp lệ.',
    ),
  timeline: z.string().max(100),
  message: z.string().trim().max(4000, 'Tối đa 4.000 ký tự.'),
  website: honeypot,
});
export type OrderFormValues = z.infer<typeof orderFormSchema>;
export const contactFormSchema = z.object({
  name,
  email,
  phone: z.union([z.literal(''), phone]),
  subject: z
    .string()
    .trim()
    .min(3, 'Vui lòng nhập chủ đề (ít nhất 3 ký tự).')
    .max(160, 'Tối đa 160 ký tự.'),
  message: z
    .string()
    .trim()
    .min(10, 'Vui lòng mô tả nhu cầu bằng ít nhất 10 ký tự.')
    .max(4000, 'Tối đa 4.000 ký tự.'),
  website: honeypot,
});
export type ContactFormValues = z.infer<typeof contactFormSchema>;
