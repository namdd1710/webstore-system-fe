'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  editableRequestStatuses,
  requestFormSchema,
  requestPermission,
  requestStatusLabels,
  type RequestUpdateValues,
} from '../../application/request-form-schemas';
import { useAdminOrderRequest } from '../../application/use-admin-requests';
import { useAdminUsers } from '../../application/use-admin-users';
import { hasPermission, useMe } from '../../application/use-me';
import { authErrorMessage } from '../../infrastructure/auth-api';
import { updateAdminRequest, type AdminRequest } from '../../infrastructure/requests-api';
import { AdminError, AdminLoading } from './admin-feedback';
import { requestCustomer, requestDate, requestTitle, RequestStatusChip } from './request-display';

interface DetailPanelProps {
  request: AdminRequest;
  onClose: () => void;
  onSaved: (values: RequestUpdateValues) => Promise<void>;
}

export function RequestDetailPanel(props: DetailPanelProps) {
  const detail = useAdminOrderRequest(
    props.request.kind === 'order' ? props.request.id : undefined,
  );

  if (props.request.kind === 'order' && (detail.isPending || detail.isFetching || detail.isError)) {
    return (
      <Dialog
        open
        fullWidth
        maxWidth="md"
        onClose={props.onClose}
        aria-labelledby="request-detail-title"
      >
        <DialogTitle id="request-detail-title">
          Chi tiết đơn {requestTitle(props.request)}
        </DialogTitle>
        <DialogContent dividers>
          {detail.isError ? (
            <AdminError
              title="Không tải được chi tiết đơn"
              message={authErrorMessage(
                detail.error,
                'Dữ liệu đơn không hợp lệ. Vui lòng thử lại.',
              )}
              onRetry={() => void detail.refetch()}
            />
          ) : (
            <AdminLoading label="Đang tải chi tiết đơn…" />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={props.onClose}>Đóng</Button>
        </DialogActions>
      </Dialog>
    );
  }

  const request = props.request.kind === 'order' ? detail.data! : props.request;
  return <RequestEditor {...props} request={request} />;
}

function RequestEditor({ request, onClose, onSaved }: DetailPanelProps) {
  const { data: me } = useMe();
  const canUpdate = hasPermission(me, requestPermission(request.kind, 'update'));
  const canReadUsers = hasPermission(me, 'user:read');
  const users = useAdminUsers(request.kind === 'order');
  const activeUsers = (users.data ?? []).filter((user) => user.status === 'active');
  const assignedToId = request.kind === 'order' ? request.assignedToId : undefined;
  const assignee =
    users.data?.find((user) => user.id === assignedToId) ??
    (assignedToId && (me?.id === assignedToId || me?._id === assignedToId) ? me : undefined);
  const assigneeLabel = assignedToId
    ? assignee
      ? userLabel(assignee)
      : `ID: ${assignedToId}`
    : 'Chưa phân công';
  const statuses = editableRequestStatuses(request.kind, request.status);
  const {
    control,
    register,
    handleSubmit,
    formState: { errors, dirtyFields, isDirty, isSubmitting },
  } = useForm<RequestUpdateValues>({
    resolver: zodResolver(requestFormSchema(request.kind, request.status)),
    defaultValues: {
      status: request.status,
      adminNote: request.adminNote,
      assignedToId: assignedToId ?? null,
    },
  });
  const { ref: noteRef, ...noteField } = register('adminNote');
  const mutation = useMutation({
    mutationFn: (values: RequestUpdateValues) => updateAdminRequest(request, values),
    onSuccess: (_data, values) => onSaved(values),
  });
  const busy = isSubmitting || mutation.isPending;

  async function submit(values: RequestUpdateValues) {
    if (!canUpdate || !isDirty || mutation.isPending) return;
    try {
      const { assignedToId: nextAssigneeId, ...fields } = values;
      await mutation.mutateAsync({
        ...fields,
        ...(request.kind === 'order' && canReadUsers && dirtyFields.assignedToId
          ? { assignedToId: nextAssigneeId }
          : {}),
      });
    } catch {
      // Keep the form open and retain input for a retry.
    }
  }

  return (
    <Dialog
      open
      fullWidth
      maxWidth="md"
      onClose={busy ? undefined : onClose}
      aria-labelledby="request-detail-title"
    >
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit(submit)}
        aria-busy={busy}
        sx={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
      >
        <DialogTitle id="request-detail-title" sx={{ overflowWrap: 'anywhere' }}>
          {request.kind === 'order' ? 'Chi tiết đơn' : 'Chi tiết liên hệ'} {requestTitle(request)}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={3}>
            <Box>
              <RequestStatusChip status={request.status} />
            </Box>
            <RequestSummary request={request} assigneeLabel={assigneeLabel} />
            {request.kind === 'order' &&
              canReadUsers &&
              (users.isPending ? (
                <AdminLoading label="Đang tải danh sách người phụ trách…" />
              ) : users.isError ? (
                <AdminError
                  title="Không tải được người phụ trách"
                  message={authErrorMessage(
                    users.error,
                    'Vui lòng thử tải lại danh sách quản trị viên.',
                  )}
                  onRetry={() => void users.refetch()}
                />
              ) : null)}
            <Divider />
            {canUpdate ? (
              <Stack spacing={2.5}>
                <Typography component="h2" variant="h6">
                  Cập nhật xử lý
                </Typography>
                <Controller
                  name="status"
                  control={control}
                  render={({ field: { ref, ...field } }) => (
                    <TextField
                      {...field}
                      inputRef={ref}
                      select
                      fullWidth
                      label="Trạng thái xử lý"
                      disabled={busy}
                      error={Boolean(errors.status)}
                      helperText={
                        errors.status?.message ||
                        (request.kind === 'order' && statuses.length === 1
                          ? 'Đơn đã kết thúc xử lý. Bạn vẫn có thể cập nhật ghi chú và người phụ trách.'
                          : 'Chọn trạng thái sau khi xử lý yêu cầu.')
                      }
                    >
                      {statuses.map((status) => (
                        <MenuItem key={status} value={status}>
                          {requestStatusLabels[status]}
                        </MenuItem>
                      ))}
                    </TextField>
                  )}
                />
                {request.kind === 'order' && (
                  <Controller
                    name="assignedToId"
                    control={control}
                    render={({ field: { ref, value, onChange, ...field } }) => (
                      <TextField
                        {...field}
                        inputRef={ref}
                        id="request-assignee"
                        select
                        fullWidth
                        label="Người phụ trách"
                        value={value ?? ''}
                        onChange={(event) => onChange(event.target.value || null)}
                        disabled={busy || !canReadUsers || !users.isSuccess}
                        error={Boolean(errors.assignedToId)}
                        helperText={
                          errors.assignedToId?.message ||
                          (!canReadUsers
                            ? 'Bạn cần quyền user:read để chọn người phụ trách.'
                            : users.isSuccess && !activeUsers.length
                              ? 'Không có quản trị viên đang hoạt động. Bạn vẫn có thể bỏ phân công.'
                              : 'Chọn quản trị viên đang hoạt động hoặc bỏ phân công.')
                        }
                        slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
                      >
                        <MenuItem value="">Chưa phân công</MenuItem>
                        {assignedToId && !activeUsers.some((user) => user.id === assignedToId) && (
                          <MenuItem value={assignedToId} disabled>
                            {assigneeLabel}
                          </MenuItem>
                        )}
                        {activeUsers.map((user) => (
                          <MenuItem key={user.id} value={user.id}>
                            {userLabel(user)}
                          </MenuItem>
                        ))}
                      </TextField>
                    )}
                  />
                )}
                <TextField
                  {...noteField}
                  inputRef={noteRef}
                  label="Ghi chú nội bộ"
                  fullWidth
                  multiline
                  minRows={4}
                  disabled={busy}
                  error={Boolean(errors.adminNote)}
                  helperText={errors.adminNote?.message || 'Tối đa 4.000 ký tự.'}
                />
              </Stack>
            ) : (
              <Box component="dl" sx={{ m: 0 }}>
                <DetailField label="Ghi chú nội bộ" value={request.adminNote} />
              </Box>
            )}
            {mutation.isError && (
              <Alert severity="error">
                {authErrorMessage(mutation.error, 'Không lưu được yêu cầu. Vui lòng thử lại.')}
              </Alert>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={busy}>
            {canUpdate ? 'Hủy' : 'Đóng'}
          </Button>
          {canUpdate && (
            <Button type="submit" variant="contained" disabled={busy || !isDirty}>
              {busy ? 'Đang lưu…' : 'Lưu thay đổi'}
            </Button>
          )}
        </DialogActions>
      </Box>
    </Dialog>
  );
}

function DetailField({ label, value }: { label: string; value?: string | null }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography component="dt" variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography
        component="dd"
        sx={{ m: 0, mt: 0.5, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
      >
        {value || '—'}
      </Typography>
    </Box>
  );
}

function userLabel(user: { name?: string; email: string }) {
  return user.name ? `${user.name} (${user.email})` : user.email;
}

function RequestSummary({
  request,
  assigneeLabel,
}: {
  request: AdminRequest;
  assigneeLabel: string;
}) {
  const customer = requestCustomer(request);
  return (
    <Stack spacing={2.5}>
      <Box
        component="dl"
        sx={{ m: 0, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2.5 }}
      >
        <DetailField label="Khách hàng" value={customer.name} />
        <DetailField label="Email" value={customer.email} />
        <DetailField label="Số điện thoại" value={customer.phone} />
        <DetailField label="Ngày gửi" value={requestDate(request.createdAt)} />
        <DetailField label="Cập nhật lần cuối" value={requestDate(request.updatedAt)} />
        {request.kind === 'order' && (
          <>
            <DetailField label="Công ty" value={request.customer.company} />
            <DetailField label="Địa chỉ" value={request.customer.address} />
            <DetailField label="Giao diện đặt mua" value={request.themeName} />
            <DetailField label="Slug giao diện" value={request.themeSlug} />
            <DetailField
              label="Ngân sách dự kiến"
              value={
                request.budget == null ? undefined : `${request.budget.toLocaleString('vi-VN')} VND`
              }
            />
            <DetailField label="Thời gian dự kiến" value={request.timeline} />
            <DetailField label="Phân công" value={assigneeLabel} />
            <DetailField
              label="Nguồn yêu cầu"
              value={
                request.source === 'theme_detail'
                  ? 'Trang giao diện'
                  : request.source === 'contact_page'
                    ? 'Trang liên hệ'
                    : request.source
              }
            />
            {(
              [
                ['Đã liên hệ lúc', request.contactedAt],
                ['Đã báo giá lúc', request.quotedAt],
                ['Đã chốt lúc', request.convertedAt],
                ['Từ chối lúc', request.rejectedAt],
              ] as const
            ).map(([label, value]) =>
              value ? <DetailField key={label} label={label} value={requestDate(value)} /> : null,
            )}
          </>
        )}
      </Box>
      {request.kind === 'order' && request.customer.note && (
        <Box component="dl" sx={{ m: 0 }}>
          <DetailField label="Ghi chú khách hàng" value={request.customer.note} />
        </Box>
      )}
      <Box component="dl" sx={{ m: 0 }}>
        <DetailField label="Nội dung yêu cầu" value={request.message} />
      </Box>
    </Stack>
  );
}
