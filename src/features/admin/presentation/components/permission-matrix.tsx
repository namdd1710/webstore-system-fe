'use client';

import { Box, Checkbox, FormControlLabel, Paper, Stack, Typography } from '@mui/material';
import type { Permission } from '../../infrastructure/roles-api';

const groupLabels: Record<string, string> = {
  theme: 'Giao diện',
  category: 'Danh mục',
  media: 'Tệp & hình ảnh',
  order_request: 'Đơn đặt mua',
  contact_request: 'Liên hệ',
  user: 'Người dùng',
  role: 'Vai trò & phân quyền',
  system: 'Hệ thống',
};

export function PermissionMatrix({
  permissions,
  selectedIds,
  onChange,
  disabled = false,
}: {
  permissions: Permission[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  disabled?: boolean;
}) {
  const groups = new Map<string, Permission[]>();
  for (const permission of permissions) {
    const group = groups.get(permission.group) ?? [];
    group.push(permission);
    groups.set(permission.group, group);
  }
  const selected = new Set(selectedIds);

  return (
    <Stack spacing={2}>
      {[...groups.entries()].map(([group, items]) => {
        const label = groupLabels[group] ?? group;
        const ids = items.map((permission) => permission.id);
        const selectedCount = ids.filter((id) => selected.has(id)).length;
        return (
          <Paper
            component="fieldset"
            variant="outlined"
            key={group}
            sx={{ m: 0, minWidth: 0, p: { xs: 2, md: 3 } }}
          >
            <Typography component="legend" variant="h6" sx={{ px: 1 }}>
              {label}
            </Typography>
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              sx={{ mb: 1 }}
            >
              <FormControlLabel
                label="Chọn cả nhóm"
                control={
                  <Checkbox
                    checked={selectedCount === ids.length}
                    indeterminate={selectedCount > 0 && selectedCount < ids.length}
                    disabled={disabled}
                    slotProps={{ input: { 'aria-label': `Chọn tất cả quyền nhóm ${label}` } }}
                    onChange={(_, checked) =>
                      onChange(
                        checked
                          ? [...new Set([...selectedIds, ...ids])]
                          : selectedIds.filter((id) => !ids.includes(id)),
                      )
                    }
                  />
                }
              />
              <Typography variant="caption" color="text.secondary">
                {selectedCount}/{ids.length} quyền
              </Typography>
            </Stack>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, minmax(0, 1fr))' },
                gap: 1.5,
              }}
            >
              {items.map((permission) => (
                <FormControlLabel
                  key={permission.id}
                  sx={{ m: 0, alignItems: 'flex-start' }}
                  control={
                    <Checkbox
                      name={permission.slug}
                      checked={selected.has(permission.id)}
                      disabled={disabled}
                      onChange={(_, checked) =>
                        onChange(
                          checked
                            ? [...selectedIds, permission.id]
                            : selectedIds.filter((id) => id !== permission.id),
                        )
                      }
                    />
                  }
                  label={
                    <Box component="span" sx={{ display: 'block', pt: 0.75 }}>
                      <Typography component="span" sx={{ display: 'block' }}>
                        {permission.name}
                      </Typography>
                      <Typography
                        component="span"
                        variant="caption"
                        color="text.secondary"
                        sx={{ display: 'block', overflowWrap: 'anywhere' }}
                      >
                        {permission.slug}
                      </Typography>
                      {permission.description && (
                        <Typography
                          component="span"
                          variant="caption"
                          color="text.secondary"
                          sx={{ display: 'block' }}
                        >
                          {permission.description}
                        </Typography>
                      )}
                    </Box>
                  }
                />
              ))}
            </Box>
          </Paper>
        );
      })}
    </Stack>
  );
}
