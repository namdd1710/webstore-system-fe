import { AdminPage } from '@/features/admin/presentation/components/admin-page';
import { CategoriesManager } from '@/features/admin/presentation/components/categories-manager';

export default function CategoriesPage() {
  return (
    <AdminPage
      title="Danh mục"
      description="Sắp xếp danh mục cho kho giao diện."
      permission="category:manage"
    >
      <CategoriesManager />
    </AdminPage>
  );
}
