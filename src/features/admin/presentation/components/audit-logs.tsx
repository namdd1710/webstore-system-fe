'use client';

import { useState } from 'react';
import RefreshIcon from '@mui/icons-material/Refresh';
import {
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
import { useAdminAuditLogs } from '../../application/use-admin-audit';
import type { AuditLog } from '../../infrastructure/audit-api';
import { authErrorMessage } from '../../infrastructure/auth-api';
import { AdminEmpty, AdminError, AdminLoading } from './admin-feedback';

function AuditActor({ actor }: { actor: AuditLog['userId'] }) {
  if (!actor || typeof actor === 'string') return actor || '—';

  const id = actor._id || actor.id;
  const label = actor.name || actor.email || id || '—';

  return (
    <>
      <Typography variant="body2">{label}</Typography>
      {actor.name && actor.email && (
        <Typography variant="caption" color="text.secondary" display="block">
          {actor.email}
        </Typography>
      )}
      {id && id !== label && (
        <Typography variant="caption" color="text.secondary" display="block">
          {id}
        </Typography>
      )}
    </>
  );
}

export function AuditLogs() {
  const [page, setPage] = useState(1);
  const logs = useAdminAuditLogs(page);
  const pagination = logs.data?.pagination;
  const totalPages = pagination
    ? Math.max(
        1,
        pagination.page,
        pagination.totalPages ?? Math.ceil(pagination.total / pagination.limit),
      )
    : 1;

  return (
    <Stack spacing={2.5}>
      <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between">
        <Typography color="text.secondary">
          {logs.data && !logs.isError
            ? `${pagination?.total ?? logs.data.items.length} bản ghi`
            : 'Hoạt động quản trị'}
        </Typography>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={() => void logs.refetch()}
          disabled={logs.isFetching}
        >
          Làm mới
        </Button>
      </Stack>
      {logs.isPending ? (
        <AdminLoading label="Đang tải nhật ký hoạt động…" />
      ) : logs.isError ? (
        <AdminError
          title="Không tải được nhật ký hoạt động"
          message={authErrorMessage(
            logs.error,
            'Dữ liệu nhật ký không hợp lệ hoặc máy chủ chưa sẵn sàng. Vui lòng thử lại.',
          )}
          onRetry={() => void logs.refetch()}
        />
      ) : !logs.data.items.length ? (
        <AdminEmpty
          title="Chưa có nhật ký hoạt động"
          message="Không có bản ghi hoạt động nào trong trang này."
        />
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table
            aria-label="Nhật ký hoạt động quản trị"
            sx={{ minWidth: 800, '& td, & th': { overflowWrap: 'anywhere', maxWidth: 280 } }}
          >
            <TableHead>
              <TableRow>
                <TableCell>Thời gian</TableCell>
                <TableCell>Hành động</TableCell>
                <TableCell>Tài nguyên</TableCell>
                <TableCell>Người thực hiện</TableCell>
                <TableCell>Địa chỉ IP</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {logs.data.items.map((log, index) => (
                <TableRow key={log._id || log.id || `${page}-${index}`} hover>
                  <TableCell component="th" scope="row">
                    <Typography
                      component="time"
                      dateTime={log.createdAt}
                      title={log.createdAt}
                      variant="body2"
                    >
                      {new Date(log.createdAt).toLocaleString('vi-VN')}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={log.action}
                      size="small"
                      variant="outlined"
                      sx={{ height: 'auto', '& .MuiChip-label': { whiteSpace: 'normal', py: 0.5 } }}
                    />
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{log.resource}</Typography>
                    {log.resourceId && (
                      <Typography variant="caption" color="text.secondary">
                        {log.resourceId}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <AuditActor actor={log.userId} />
                  </TableCell>
                  <TableCell>{log.ipAddress || '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {!logs.isError && pagination && totalPages > 1 && (
        <Pagination
          aria-label="Phân trang nhật ký hoạt động"
          count={totalPages}
          page={pagination.page}
          onChange={(_, nextPage) => setPage(nextPage)}
          disabled={logs.isFetching}
          color="primary"
          size="small"
          sx={{ alignSelf: 'center' }}
          getItemAriaLabel={(type, itemPage, selected) => {
            if (type === 'page') return `${selected ? 'Trang' : 'Đi đến trang'} ${itemPage}`;
            return type === 'next' ? 'Trang sau' : 'Trang trước';
          }}
        />
      )}
    </Stack>
  );
}
