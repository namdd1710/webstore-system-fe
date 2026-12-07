import { z } from 'zod';

export function userFormSchema(editing: boolean) {
  const password = z
    .string()
    .min(12, 'Mật khẩu phải có ít nhất 12 ký tự.')
    .max(72, 'Mật khẩu có tối đa 72 ký tự.');

  return z.object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, 'Vui lòng nhập email.')
      .email('Email không hợp lệ.')
      .max(254, 'Email có tối đa 254 ký tự.'),
    name: z.string().trim().min(1, 'Vui lòng nhập tên người dùng.').max(120, 'Tối đa 120 ký tự.'),
    password: editing ? z.union([z.literal(''), password]) : password,
    roleIds: z.array(z.string().min(1)).min(1, 'Chọn ít nhất một vai trò.'),
    status: z.enum(['active', 'banned']),
  });
}

export type UserFormValues = z.infer<ReturnType<typeof userFormSchema>>;
