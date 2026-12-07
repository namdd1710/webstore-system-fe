'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import RefreshIcon from '@mui/icons-material/Refresh';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  MenuItem,
  Pagination,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import {
  requestPermission,
  requestStatuses,
  requestStatusLabels,
  type RequestKind,
  type RequestStatus,
} from '../../application/request-form-schemas';
import { adminRequestsKey, useAdminRequests } from '../../application/use-admin-requests';
import { hasPermission, useMe } from '../../application/use-me';
import { authErrorMessage } from '../../infrastructure/auth-api';
import {
  deleteAdminOrderRequest,
  type AdminOrderRequest,
  type AdminRequest,
  type RequestFilters,
} from '../../infrastructure/requests-api';
import { AdminEmpty, AdminError, AdminLoading } from './admin-feedback';
import { RequestDetailPanel } from './request-detail-panel';
import { requestCustomer, requestDate, requestTitle, RequestStatusChip } from './request-display';

export function RequestsManager({ kind }: { kind: RequestKind }) {
  const queryClient = useQueryClient();
  const { data: me, accessToken } = useMe();
  const [filters, setFilters] = useState<RequestFilters>({ page: 1, status: '', search: '' });
  const [searchInput, setSearchInput] = useState('');
  const requests = useAdminRequests(kind, filters);
  const [selected, setSelected] = useState<AdminRequest | null>(null);
  const [deleting, setDeleting] = useState<AdminOrderRequest | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const canRead = hasPermission(me, requestPermission(kind, 'read'));
  const canDelete = kind === 'order' && hasPermission(me, 'order_request:delete');
  const label = kind === 'order' ? 'đơn đặt mua' : 'liên hệ';
  const filtered = Boolean(filters.status || filters.search);

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: adminRequestsKey(accessToken, kind) });
  }

  function retreatFromEmptyPage() {
    if (requests.data?.items.length === 1 && filters.page > 1) {
      setFilters((current) => ({ ...current, page: current.page - 1 }));
    }
  }

  const remove = useMutation({
    mutationFn: (request: AdminOrderRequest) => deleteAdminOrderRequest(request.id),
    onSuccess: async () => {
      setDeleting(null);
      setNotice('Đã xóa đơn đặt mua.');
      retreatFromEmptyPage();
      await refresh();
    },
  });

  return (
    <Stack spacing={2.5}>
      <Paper variant="outlined" sx={{ p: 2 }}>
        <Stack spacing={2}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              id="request-status-filter"
              select
              label="Lọc theo trạng thái"
              value={filters.status}
              onChange={(event) => {
                setNotice(null);
                setFilters((current) => ({
                  ...current,
                  page: 1,
                  status: event.target.value as RequestStatus | '',
                }));
              }}
              disabled={remove.isPending}
              sx={{ minWidth: 210 }}
            >
              <MenuItem value="">Tất cả trạng thái</MenuItem>
              {requestStatuses(kind).map((status) => (
                <MenuItem key={status} value={status}>
                  {requestStatusLabels[status]}
                </MenuItem>
              ))}
            </TextField>
            <Box
              component="form"
              role="search"
              aria-label={`Tìm ${label}`}
              onSubmit={(event) => {
                event.preventDefault();
                setNotice(null);
                setFilters((current) => ({ ...current, page: 1, search: searchInput.trim() }));
              }}
              sx={{ display: 'flex', gap: 1, flex: 1 }}
            >
              <TextField
                label={`Tìm ${label}`}
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                slotProps={{ htmlInput: { maxLength: 100 } }}
                disabled={remove.isPending}
                fullWidth
              />
              <Button type="submit" variant="outlined" disabled={remove.isPending}>
                Tìm
              </Button>
            </Box>
          </Stack>
          {filtered && (
            <Button
              sx={{ alignSelf: 'flex-start' }}
              disabled={remove.isPending}
              onClick={() => {
                setSearchInput('');
                setFilters({ page: 1, status: '', search: '' });
                setNotice(null);
              }}
            >
              Xóa bộ lọc
            </Button>
          )}
        </Stack>
      </Paper>
      <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between">
        <Typography color="text.secondary">
          {requests.data ? `${requests.data.pagination.total} ${label}` : `Danh sách ${label}`}
        </Typography>
        <Button
          startIcon={<RefreshIcon />}
          disabled={requests.isFetching || remove.isPending}
          onClick={() => void requests.refetch()}
        >
          Làm mới
        </Button>
      </Stack>
      {notice && (
        <Alert severity="success" role="status" onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      )}
      {requests.isPending ? (
        <AdminLoading label={`Đang tải danh sách ${label}…`} />
      ) : requests.isError ? (
        <AdminError
          title={`Không tải được ${label}`}
          message={authErrorMessage(requests.error, 'Dữ liệu không hợp lệ. Vui lòng thử lại.')}
          onRetry={() => void requests.refetch()}
        />
      ) : !requests.data.items.length ? (
        <AdminEmpty
          title={filtered ? 'Không có yêu cầu phù hợp' : `Chưa có ${label}`}
          message={
            filtered
              ? 'Thử thay đổi trạng thái hoặc từ khóa tìm kiếm.'
              : 'Yêu cầu của khách hàng sẽ xuất hiện tại đây.'
          }
        />
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table aria-label={`Danh sách ${label}`} sx={{ minWidth: 760 }}>
            <TableHead>
              <TableRow>
                <TableCell>{kind === 'order' ? 'Mã đơn / Giao diện' : 'Chủ đề'}</TableCell>
                <TableCell>Khách hàng</TableCell>
                <TableCell>Trạng thái</TableCell>
                <TableCell>Ngày gửi</TableCell>
                <TableCell align="right">Thao tác</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {requests.data.items.map((request) => {
                const customer = requestCustomer(request);
                return (
                  <TableRow key={request.id} hover>
                    <TableCell
                      component="th"
                      scope="row"
                      sx={{ maxWidth: 280, overflowWrap: 'anywhere' }}
                    >
                      <Typography fontWeight={700}>{requestTitle(request)}</Typography>
                      {request.kind === 'order' && (
                        <Typography variant="body2" color="text.secondary">
                          {request.themeName || 'Tư vấn giao diện'}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell sx={{ maxWidth: 260, overflowWrap: 'anywhere' }}>
                      <Typography>{customer.name}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {customer.email}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {customer.phone}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <RequestStatusChip status={request.status} />
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      {requestDate(request.createdAt)}
                    </TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={1} justifyContent="flex-end">
                        <Button
                          size="small"
                          aria-label={`Xem chi tiết ${requestTitle(request)}`}
                          disabled={remove.isPending}
                          onClick={() => {
                            if (!canRead) return;
                            setNotice(null);
                            setSelected(request);
                          }}
                        >
                          Chi tiết
                        </Button>
                        {canDelete && request.kind === 'order' && (
                          <Button
                            size="small"
                            color="error"
                            aria-label={`Xóa đơn ${request.code}`}
                            disabled={remove.isPending}
                            onClick={() => {
                              if (!canDelete) return;
                              setNotice(null);
                              remove.reset();
                              setDeleting(request);
                            }}
                          >
                            Xóa
                          </Button>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {requests.data && requests.data.pagination.totalPages > 1 && (
        <Pagination
          aria-label={`Phân trang ${label}`}
          count={requests.data.pagination.totalPages}
          page={filters.page}
          disabled={requests.isFetching || remove.isPending}
          onChange={(_event, page) => setFilters((current) => ({ ...current, page }))}
        />
      )}
      {selected && canRead && (
        <RequestDetailPanel
          key={selected.id}
          request={selected}
          onClose={() => setSelected(null)}
          onSaved={async (values) => {
            setSelected(null);
            setNotice(`Đã cập nhật ${label}.`);
            if (filters.status && filters.status !== values.status) retreatFromEmptyPage();
            await refresh();
          }}
        />
      )}
      {deleting && canDelete && (
        <Dialog
          open
          fullWidth
          maxWidth="xs"
          onClose={remove.isPending ? undefined : () => setDeleting(null)}
          aria-labelledby="request-delete-title"
          aria-describedby="request-delete-message"
        >
          <DialogTitle id="request-delete-title">Xóa đơn {deleting.code}?</DialogTitle>
          <DialogContent>
            <DialogContentText id="request-delete-message">
              Đơn đặt mua và thông tin khách hàng trong đơn sẽ bị xóa vĩnh viễn.
            </DialogContentText>
            {remove.isError && (
              <Alert severity="error" sx={{ mt: 2 }}>
                {authErrorMessage(remove.error, 'Không xóa được đơn. Vui lòng thử lại.')}
              </Alert>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleting(null)} disabled={remove.isPending}>
              Hủy
            </Button>
            <Button
              variant="contained"
              color="error"
              disabled={remove.isPending}
              onClick={() => {
                if (canDelete && !remove.isPending) remove.mutate(deleting);
              }}
            >
              {remove.isPending ? 'Đang xóa…' : 'Xác nhận xóa'}
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </Stack>
  );
}
