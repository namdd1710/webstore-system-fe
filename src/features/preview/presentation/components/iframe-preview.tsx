'use client';

import OpenInNewRounded from '@mui/icons-material/OpenInNewRounded';
import RefreshRounded from '@mui/icons-material/RefreshRounded';
import { Alert, Box, Button, LinearProgress, Stack, Typography } from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { safeDemoUrl } from '@/features/catalog/presentation/shop-utils';
import { DeviceSwitcher, devices, type PreviewDevice } from './device-switcher';

function PreviewFrame({
  src,
  title,
  device,
}: {
  src: string;
  title: string;
  device: PreviewDevice;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [availableWidth, setAvailableWidth] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!container.current) return;
    const observer = new ResizeObserver(([entry]) => setAvailableWidth(entry.contentRect.width));
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (loaded || failed) return;
    const timer = setTimeout(() => setSlow(true), 15_000);
    return () => clearTimeout(timer);
  }, [loaded, failed]);
  const { width, height } = devices[device];
  const scale = availableWidth ? Math.min(1, availableWidth / width) : 0;
  return (
    <>
      {!loaded && !failed && <LinearProgress aria-label="Đang tải bản demo" />}
      {(slow || failed) && (
        <Alert severity="info" sx={{ m: 2 }}>
          Demo đang tải chậm hoặc không cho phép nhúng. Bạn có thể mở bản gốc trong tab mới.
        </Alert>
      )}
      <Box
        ref={container}
        sx={{
          width: '100%',
          bgcolor: '#e7eeeb',
          p: { xs: 1, sm: 2 },
          minHeight: 220,
          overflow: 'hidden',
        }}
      >
        <Box
          sx={{
            position: 'relative',
            width: width * scale,
            height: height * scale,
            mx: 'auto',
            bgcolor: 'white',
            boxShadow: '0 4px 20px #173b3a18',
          }}
        >
          <iframe
            title={title}
            src={src}
            width={width}
            height={height}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            style={{
              display: 'block',
              border: 0,
              position: 'absolute',
              top: 0,
              left: 0,
              width,
              height,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
              backgroundColor: 'white',
            }}
          />
        </Box>
      </Box>
    </>
  );
}

export function IframePreview({ demoUrl, name }: { demoUrl?: string | null; name: string }) {
  const [device, setDevice] = useState<PreviewDevice>('desktop');
  const [attempt, setAttempt] = useState(0);
  const src = safeDemoUrl(demoUrl);
  return (
    <Box
      sx={{
        border: 1,
        borderColor: 'divider',
        borderRadius: 2,
        overflow: 'hidden',
        bgcolor: 'background.paper',
      }}
    >
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems="center"
        justifyContent="space-between"
        gap={1.5}
        sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider' }}
      >
        <DeviceSwitcher value={device} onChange={setDevice} />
        <Typography variant="caption" color="text.secondary" role="status">
          {devices[device].label} · {devices[device].width}px
        </Typography>
        {src && (
          <Stack direction="row" gap={0.5}>
            <Button
              size="small"
              startIcon={<RefreshRounded />}
              onClick={() => setAttempt((value) => value + 1)}
            >
              Tải lại
            </Button>
            <Button
              component="a"
              href={src}
              target="_blank"
              rel="noopener noreferrer"
              size="small"
              endIcon={<OpenInNewRounded />}
            >
              Mở demo
            </Button>
          </Stack>
        )}
      </Stack>
      {src ? (
        <>
          <PreviewFrame
            key={`${src}:${attempt}`}
            src={src}
            title={`Bản demo ${name}`}
            device={device}
          />
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: 'block', px: 2, py: 1.5 }}
          >
            Nếu bản demo không hiển thị, hãy chọn “Mở demo” để xem trong tab mới.
          </Typography>
        </>
      ) : (
        <Stack
          alignItems="center"
          justifyContent="center"
          sx={{ minHeight: 300, p: 4, textAlign: 'center' }}
          spacing={1.5}
        >
          <Typography component="h2" variant="h6">
            Bản demo đang được cập nhật
          </Typography>
          <Typography color="text.secondary" sx={{ maxWidth: 440 }}>
            Bạn vẫn có thể xem thông tin giao diện và gửi yêu cầu để được tư vấn bản demo.
          </Typography>
        </Stack>
      )}
    </Box>
  );
}
