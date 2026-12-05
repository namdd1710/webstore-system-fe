'use client';

import Image from 'next/image';
import ImageOutlined from '@mui/icons-material/ImageOutlined';
import { Box, Stack, Typography } from '@mui/material';
import { useState } from 'react';

export function ThemeImage({
  src,
  alt,
  priority = false,
}: {
  src?: string;
  alt: string;
  priority?: boolean;
}) {
  const [failedSrc, setFailedSrc] = useState<string>();
  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: 'inherit',
        bgcolor: '#edf3f0',
      }}
    >
      {src && src !== failedSrc ? (
        <Image
          src={src}
          alt={alt}
          fill
          unoptimized
          priority={priority}
          sizes="(max-width: 600px) 100vw, (max-width: 900px) 50vw, 33vw"
          onError={() => setFailedSrc(src)}
          style={{ objectFit: 'cover', objectPosition: 'top' }}
        />
      ) : (
        <Stack
          alignItems="center"
          justifyContent="center"
          spacing={1}
          sx={{ height: '100%', minHeight: 'inherit', p: 3, color: 'text.secondary' }}
        >
          <ImageOutlined sx={{ fontSize: 40, opacity: 0.5 }} />
          <Typography variant="caption">Ảnh giao diện đang được cập nhật</Typography>
        </Stack>
      )}
    </Box>
  );
}
