'use client';

import DesktopWindowsOutlined from '@mui/icons-material/DesktopWindowsOutlined';
import SmartphoneOutlined from '@mui/icons-material/SmartphoneOutlined';
import TabletMacOutlined from '@mui/icons-material/TabletMacOutlined';
import { ToggleButton, ToggleButtonGroup, Tooltip } from '@mui/material';

export const devices = {
  desktop: {
    width: 1440,
    height: 900,
    label: 'Máy tính',
    icon: <DesktopWindowsOutlined fontSize="small" />,
  },
  tablet: {
    width: 768,
    height: 1024,
    label: 'Máy tính bảng',
    icon: <TabletMacOutlined fontSize="small" />,
  },
  mobile: {
    width: 390,
    height: 844,
    label: 'Điện thoại',
    icon: <SmartphoneOutlined fontSize="small" />,
  },
};
export type PreviewDevice = keyof typeof devices;
export function DeviceSwitcher({
  value,
  onChange,
}: {
  value: PreviewDevice;
  onChange: (device: PreviewDevice) => void;
}) {
  return (
    <ToggleButtonGroup
      exclusive
      size="small"
      value={value}
      onChange={(_, next: PreviewDevice | null) => {
        if (next) onChange(next);
      }}
      aria-label="Thiết bị xem trước"
      sx={{ bgcolor: 'background.paper' }}
    >
      {(Object.keys(devices) as PreviewDevice[]).map((device) => (
        <Tooltip title={`${devices[device].label} · ${devices[device].width}px`} key={device}>
          <ToggleButton
            value={device}
            aria-label={`${devices[device].label} ${devices[device].width}px`}
            sx={{ px: 1.75 }}
          >
            {devices[device].icon}
          </ToggleButton>
        </Tooltip>
      ))}
    </ToggleButtonGroup>
  );
}
