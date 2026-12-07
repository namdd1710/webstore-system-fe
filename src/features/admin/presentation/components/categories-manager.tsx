'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import AddIcon from '@mui/icons-material/Add';
import {
  Alert,
  Button,
  Chip,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { refreshCatalog, useCatalogCategories } from '../../application/use-admin-catalog';
import { hasPermission, useMe } from '../../application/use-me';
import { authErrorMessage } from '../../infrastructure/auth-api';
import { deleteCategory, type AdminCategory } from '../../infrastructure/catalog-api';
import { AdminEmpty, AdminError, AdminLoading } from './admin-feedback';
import { CatalogDeleteDialog } from './catalog-form-controls';
import { CategoryEditor } from './category-editor';

export function CategoriesManager() {
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const categories = useCatalogCategories();
  const canManage = hasPermission(me, 'category:manage');
  const [editor, setEditor] = useState<{ category: AdminCategory | null } | null>(null);
  const [deleting, setDeleting] = useState<AdminCategory | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const remove = useMutation({
    mutationFn: (category: AdminCategory) => deleteCategory(category.id),
    onSuccess: async () => {
      await refreshCatalog(queryClient);
      setDeleting(null);
      setNotice('Đã xóa danh mục.');
    },
  });

  function openEditor(category: AdminCategory | null) {
    if (!canManage) return;
    setNotice(null);
    setEditor({ category });
  }

  return (
    <Stack spacing={2.5}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="space-between">
        <Typography color="text.secondary" sx={{ alignSelf: { sm: 'center' } }}>
          {categories.data ? `${categories.data.length} danh mục` : 'Danh sách danh mục'}
        </Typography>
        {canManage && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => openEditor(null)}
            disabled={remove.isPending}
          >
            Tạo danh mục
          </Button>
        )}
      </Stack>
      {notice && (
        <Alert severity="success" role="status" onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      )}
      {categories.isPending ? (
        <AdminLoading label="Đang tải danh sách danh mục…" />
      ) : categories.isError ? (
        <AdminError
          title="Không tải được danh mục"
          message={authErrorMessage(
            categories.error,
            'Dữ liệu danh mục không hợp lệ hoặc máy chủ chưa sẵn sàng.',
          )}
          onRetry={() => void categories.refetch()}
        />
      ) : !categories.data.length ? (
        <AdminEmpty
          title="Chưa có danh mục"
          message="Các danh mục được tạo sẽ xuất hiện tại đây."
        />
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table aria-label="Danh sách danh mục quản trị" sx={{ minWidth: 640 }}>
            <TableHead>
              <TableRow>
                <TableCell>Danh mục</TableCell>
                <TableCell>Thứ tự</TableCell>
                <TableCell>Giao diện đã xuất bản</TableCell>
                {canManage && <TableCell align="right">Thao tác</TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {categories.data.map((category) => (
                <TableRow key={category.id} hover>
                  <TableCell
                    component="th"
                    scope="row"
                    sx={{ maxWidth: 400, overflowWrap: 'anywhere' }}
                  >
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography fontWeight={700}>{category.name}</Typography>
                      {category.status === 'inactive' && (
                        <Chip label="Ngừng hoạt động" size="small" variant="outlined" />
                      )}
                    </Stack>
                    <Typography variant="body2" color="text.secondary">
                      {category.slug}
                    </Typography>
                    {category.description && (
                      <Typography variant="body2" sx={{ mt: 0.5 }}>
                        {category.description}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>{category.order}</TableCell>
                  <TableCell>{category.themeCount}</TableCell>
                  {canManage && (
                    <TableCell align="right">
                      <Stack direction="row" spacing={1} justifyContent="flex-end">
                        <Button
                          size="small"
                          aria-label={`Sửa danh mục ${category.name}`}
                          onClick={() => openEditor(category)}
                          disabled={remove.isPending}
                        >
                          Sửa
                        </Button>
                        <Button
                          size="small"
                          color="error"
                          aria-label={`Xóa danh mục ${category.name}`}
                          disabled={remove.isPending}
                          onClick={() => {
                            if (!canManage) return;
                            setNotice(null);
                            remove.reset();
                            setDeleting(category);
                          }}
                        >
                          Xóa
                        </Button>
                      </Stack>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {editor && canManage && (
        <CategoryEditor
          category={editor.category}
          onClose={() => setEditor(null)}
          onSaved={() => {
            setEditor(null);
            setNotice('Đã lưu danh mục.');
          }}
        />
      )}
      {deleting && canManage && (
        <CatalogDeleteDialog
          title={`Xóa danh mục “${deleting.name}”?`}
          message="Chỉ có thể xóa danh mục không có giao diện hoặc danh mục con."
          busy={remove.isPending}
          error={
            remove.isError
              ? authErrorMessage(remove.error, 'Không xóa được danh mục. Vui lòng thử lại.')
              : undefined
          }
          onClose={() => setDeleting(null)}
          onConfirm={() => {
            if (canManage && !remove.isPending) remove.mutate(deleting);
          }}
        />
      )}
    </Stack>
  );
}
