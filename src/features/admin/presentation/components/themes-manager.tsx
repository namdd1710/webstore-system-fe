'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import AddIcon from '@mui/icons-material/Add';
import {
  Alert,
  Button,
  Chip,
  Pagination,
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
import { refreshCatalog, useAdminThemes } from '../../application/use-admin-catalog';
import { hasPermission, useMe } from '../../application/use-me';
import { authErrorMessage } from '../../infrastructure/auth-api';
import { deleteTheme, publishTheme, type AdminTheme } from '../../infrastructure/catalog-api';
import { AdminEmpty, AdminError, AdminLoading } from './admin-feedback';
import { CatalogDeleteDialog } from './catalog-form-controls';
import { ThemeEditor } from './theme-editor';

const statusLabels = { draft: 'Bản nháp', published: 'Đã xuất bản', archived: 'Lưu trữ' };

export function ThemesManager() {
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const [page, setPage] = useState(1);
  const themes = useAdminThemes(page);
  const [editor, setEditor] = useState<{ theme: AdminTheme | null } | null>(null);
  const [deleting, setDeleting] = useState<AdminTheme | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const canCreate = hasPermission(me, 'theme:create');
  const canUpdate = hasPermission(me, 'theme:update');
  const canDelete = hasPermission(me, 'theme:delete');
  const canPublish = hasPermission(me, 'theme:publish');
  const hasActions = canUpdate || canDelete || canPublish;

  const publish = useMutation({
    mutationFn: (theme: AdminTheme) => publishTheme(theme.id),
    onSuccess: async () => {
      await refreshCatalog(queryClient);
      setNotice('Đã xuất bản giao diện.');
    },
  });
  const remove = useMutation({
    mutationFn: (theme: AdminTheme) => deleteTheme(theme.id),
    onSuccess: async () => {
      if (themes.data?.items.length === 1 && page > 1) setPage(page - 1);
      await refreshCatalog(queryClient);
      setDeleting(null);
      setNotice('Đã xóa giao diện.');
    },
  });
  const busy = publish.isPending || remove.isPending;

  function openEditor(theme: AdminTheme | null) {
    if (theme ? !canUpdate : !canCreate) return;
    setNotice(null);
    publish.reset();
    setEditor({ theme });
  }

  return (
    <Stack spacing={2.5}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="space-between">
        <Typography color="text.secondary" sx={{ alignSelf: { sm: 'center' } }}>
          {themes.data ? `${themes.data.pagination.total} giao diện` : 'Danh sách giao diện'}
        </Typography>
        {canCreate && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => openEditor(null)}
            disabled={busy}
          >
            Tạo giao diện
          </Button>
        )}
      </Stack>
      {notice && (
        <Alert severity="success" role="status" onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      )}
      {publish.isError && (
        <Alert severity="error" onClose={() => publish.reset()}>
          {authErrorMessage(publish.error, 'Không xuất bản được giao diện. Vui lòng thử lại.')}
        </Alert>
      )}
      {themes.isPending ? (
        <AdminLoading label="Đang tải danh sách giao diện…" />
      ) : themes.isError ? (
        <AdminError
          title="Không tải được giao diện"
          message={authErrorMessage(
            themes.error,
            'Dữ liệu giao diện không hợp lệ hoặc máy chủ chưa sẵn sàng.',
          )}
          onRetry={() => void themes.refetch()}
        />
      ) : !themes.data.items.length ? (
        <AdminEmpty
          title="Chưa có giao diện"
          message="Các giao diện được tạo sẽ xuất hiện tại đây."
        />
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table aria-label="Danh sách giao diện quản trị" sx={{ minWidth: 640 }}>
            <TableHead>
              <TableRow>
                <TableCell>Giao diện</TableCell>
                <TableCell align="right">Giá</TableCell>
                <TableCell>Trạng thái</TableCell>
                {hasActions && <TableCell align="right">Thao tác</TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {themes.data.items.map((theme) => (
                <TableRow key={theme.id} hover>
                  <TableCell
                    component="th"
                    scope="row"
                    sx={{ maxWidth: 400, overflowWrap: 'anywhere' }}
                  >
                    <Typography fontWeight={700}>{theme.name}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {theme.slug}
                    </Typography>
                    {theme.shortDescription && (
                      <Typography variant="body2" sx={{ mt: 0.5 }}>
                        {theme.shortDescription}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    {theme.price.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}{' '}
                    {theme.currency}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={statusLabels[theme.status]}
                      size="small"
                      color={theme.status === 'published' ? 'success' : 'default'}
                      variant="outlined"
                    />
                  </TableCell>
                  {hasActions && (
                    <TableCell align="right">
                      <Stack direction="row" spacing={1} justifyContent="flex-end">
                        {canUpdate && (
                          <Button
                            size="small"
                            aria-label={`Sửa giao diện ${theme.name}`}
                            onClick={() => openEditor(theme)}
                            disabled={busy}
                          >
                            Sửa
                          </Button>
                        )}
                        {canPublish && theme.status !== 'published' && (
                          <Button
                            size="small"
                            aria-label={`Xuất bản giao diện ${theme.name}`}
                            disabled={busy}
                            onClick={() => {
                              if (!canPublish || busy) return;
                              setNotice(null);
                              publish.mutate(theme);
                            }}
                          >
                            {publish.isPending && publish.variables.id === theme.id
                              ? 'Đang xuất bản…'
                              : 'Xuất bản'}
                          </Button>
                        )}
                        {canDelete && (
                          <Button
                            size="small"
                            color="error"
                            aria-label={`Xóa giao diện ${theme.name}`}
                            disabled={busy}
                            onClick={() => {
                              if (!canDelete) return;
                              setNotice(null);
                              publish.reset();
                              remove.reset();
                              setDeleting(theme);
                            }}
                          >
                            Xóa
                          </Button>
                        )}
                      </Stack>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {themes.data && (themes.data.pagination.totalPages > 1 || page > 1) && (
        <Pagination
          aria-label="Phân trang giao diện"
          count={Math.max(page, themes.data.pagination.totalPages)}
          page={page}
          onChange={(_, value) => setPage(value)}
          disabled={busy || themes.isFetching}
        />
      )}
      {editor && (editor.theme ? canUpdate : canCreate) && (
        <ThemeEditor
          theme={editor.theme}
          onClose={() => setEditor(null)}
          onSaved={() => {
            setEditor(null);
            setNotice('Đã lưu giao diện.');
          }}
        />
      )}
      {deleting && canDelete && (
        <CatalogDeleteDialog
          title={`Xóa giao diện “${deleting.name}”?`}
          message="Giao diện sẽ được gỡ khỏi kho giao diện."
          busy={remove.isPending}
          error={
            remove.isError
              ? authErrorMessage(remove.error, 'Không xóa được giao diện. Vui lòng thử lại.')
              : undefined
          }
          onClose={() => setDeleting(null)}
          onConfirm={() => {
            if (canDelete && !remove.isPending) remove.mutate(deleting);
          }}
        />
      )}
    </Stack>
  );
}
