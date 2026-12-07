import { Chip } from '@mui/material';
import { requestStatusLabels, type RequestStatus } from '../../application/request-form-schemas';
import type { AdminRequest } from '../../infrastructure/requests-api';

export function requestTitle(request: AdminRequest) {
  return request.kind === 'order' ? request.code : request.subject || 'Không có chủ đề';
}

export function requestCustomer(request: AdminRequest) {
  return request.kind === 'order' ? request.customer : request;
}

export function requestDate(value: string | null | undefined) {
  if (!value || !Number.isFinite(Date.parse(value))) return '—';
  return new Date(value).toLocaleString('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

export function RequestStatusChip({ status }: { status: RequestStatus }) {
  return (
    <Chip
      label={requestStatusLabels[status]}
      size="small"
      variant="outlined"
      color={
        status === 'converted' || status === 'closed'
          ? 'success'
          : status === 'new'
            ? 'info'
            : status === 'rejected' || status === 'spam'
              ? 'default'
              : 'warning'
      }
    />
  );
}
