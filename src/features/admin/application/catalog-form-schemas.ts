import { z } from 'zod';
import { mediaIdSchema } from '@/shared/domain/media';

const slug = (max: number) =>
  z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'Vui lòng nhập slug.')
    .max(max, `Tối đa ${max} ký tự.`)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Chỉ dùng chữ thường không dấu, số và dấu gạch nối.');

function validDemoUrl(value: string): boolean {
  if (!value) return true;
  if (/^\/(?!\/)/.test(value) && !/[\\\s]/.test(value)) return true;
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

export const themeFormSchema = z.object({
  name: z.string().trim().min(1, 'Vui lòng nhập tên giao diện.').max(160, 'Tối đa 160 ký tự.'),
  slug: slug(160),
  shortDescription: z.string().trim().max(300, 'Tối đa 300 ký tự.'),
  price: z
    .number({ invalid_type_error: 'Vui lòng nhập giá hợp lệ.' })
    .finite('Vui lòng nhập giá hợp lệ.')
    .min(0, 'Giá không được âm.')
    .multipleOf(0.01, 'Giá có tối đa 2 chữ số thập phân.'),
  status: z.enum(['draft', 'published', 'archived']),
  categoryIds: z.array(z.string().min(1)).max(20, 'Chọn tối đa 20 danh mục.'),
  demoUrl: z
    .string()
    .trim()
    .max(2048, 'Tối đa 2.048 ký tự.')
    .refine(validDemoUrl, 'Nhập đường dẫn bắt đầu bằng / hoặc URL http://, https:// hợp lệ.'),
  // Leave untouched media fields absent so legacy URL references survive other edits.
  thumbnail: mediaIdSchema.nullable().optional(),
  gallery: z.array(mediaIdSchema).max(30, 'Chọn tối đa 30 ảnh.').optional(),
  seo: z
    .object({
      title: z.string().nullish(),
      description: z.string().nullish(),
      keywords: z.array(z.string()).optional(),
      ogImage: mediaIdSchema.nullable(),
    })
    .optional(),
});
export type ThemeFormValues = z.infer<typeof themeFormSchema>;

export function themeWritePayload(values: ThemeFormValues) {
  const { status, ...fields } = values;
  return {
    ...fields,
    demoType: /^https?:/i.test(values.demoUrl) ? 'external' : 'internal',
    // The API accepts publishing only through POST /admin/themes/:id/publish.
    ...(status === 'published' ? {} : { status }),
  };
}

export const categoryFormSchema = z.object({
  name: z.string().trim().min(1, 'Vui lòng nhập tên danh mục.').max(100, 'Tối đa 100 ký tự.'),
  slug: slug(100),
  description: z.string().trim().max(1000, 'Tối đa 1.000 ký tự.'),
  order: z
    .number({ invalid_type_error: 'Vui lòng nhập thứ tự hợp lệ.' })
    .int('Thứ tự phải là số nguyên.')
    .min(0, 'Thứ tự không được âm.')
    .max(10000, 'Thứ tự tối đa là 10.000.'),
});
export type CategoryFormValues = z.infer<typeof categoryFormSchema>;
