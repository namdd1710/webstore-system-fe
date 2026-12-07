import { AdminPlaceholder } from '@/features/admin/presentation/components/admin-page';

export default function CategoriesPage() {
  return (
    <AdminPlaceholder
      title="Danh mục"
      description="Sắp xếp danh mục cho kho giao diện."
      permission="category:manage"
    />
  );
}
