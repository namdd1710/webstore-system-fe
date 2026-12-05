'use client';

import Link from 'next/link';
import EmailOutlined from '@mui/icons-material/EmailOutlined';
import LocalPhoneOutlined from '@mui/icons-material/LocalPhoneOutlined';
import PlaceOutlined from '@mui/icons-material/PlaceOutlined';
import ScheduleOutlined from '@mui/icons-material/ScheduleOutlined';
import {
  Box,
  Breadcrumbs,
  Container,
  Link as MuiLink,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import { usePublicSettings } from '@/features/storefront/application/use-public-api';
import { QueryError } from '@/features/storefront/presentation/components/query-state';
import { ContactForm } from '../components/contact-form';

export default function ContactPage() {
  const settings = usePublicSettings();
  return (
    <Container component="section" maxWidth="lg" sx={{ py: { xs: 5, md: 7 } }}>
      <Breadcrumbs aria-label="Đường dẫn" sx={{ mb: 3 }}>
        <MuiLink component={Link} href="/" color="inherit" underline="hover" variant="body2">
          Trang chủ
        </MuiLink>
        <Typography variant="body2">Liên hệ</Typography>
      </Breadcrumbs>
      <Typography color="primary.main" variant="overline" fontWeight={700}>
        CÙNG BẮT ĐẦU MỘT ĐIỀU MỚI
      </Typography>
      <Typography component="h1" variant="h3" sx={{ mt: 1, fontSize: { xs: 32, md: 42 } }}>
        Liên hệ tư vấn
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 1.5, maxWidth: 650, lineHeight: 1.8 }}>
        Bạn đã có ý tưởng hay đang tìm một hướng đi? Chia sẻ nhu cầu để chúng tôi cùng bạn tìm giao
        diện và giải pháp phù hợp.
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '0.8fr 1.2fr' },
          gap: { xs: 3, md: 6 },
          mt: 5,
        }}
      >
        <Box>
          <Paper variant="outlined" sx={{ p: { xs: 3, md: 4 }, bgcolor: '#eff4ec' }}>
            <Typography component="h2" variant="h5">
              Kết nối với chúng tôi
            </Typography>
            {settings.isPending ? (
              <Stack spacing={2} sx={{ mt: 3 }}>
                <Skeleton />
                <Skeleton />
                <Skeleton width="70%" />
              </Stack>
            ) : settings.isError ? (
              <Box sx={{ mt: 3 }}>
                <QueryError
                  title="Thông tin liên hệ đang tạm gián đoạn"
                  error={settings.error}
                  onRetry={() => void settings.refetch()}
                />
              </Box>
            ) : (
              <Stack spacing={3} sx={{ mt: 3 }}>
                {settings.data.hotline && (
                  <Stack direction="row" spacing={2} alignItems="center">
                    <LocalPhoneOutlined color="primary" />
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Điện thoại
                      </Typography>
                      <MuiLink
                        href={`tel:${settings.data.hotline.replace(/[^+\d]/g, '')}`}
                        underline="hover"
                        display="block"
                      >
                        {settings.data.hotline}
                      </MuiLink>
                    </Box>
                  </Stack>
                )}
                {settings.data.email && (
                  <Stack direction="row" spacing={2} alignItems="center">
                    <EmailOutlined color="primary" />
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="caption" color="text.secondary">
                        Email
                      </Typography>
                      <MuiLink
                        href={`mailto:${settings.data.email}`}
                        underline="hover"
                        display="block"
                        sx={{ overflowWrap: 'anywhere' }}
                      >
                        {settings.data.email}
                      </MuiLink>
                    </Box>
                  </Stack>
                )}
                {settings.data.address && (
                  <Stack direction="row" spacing={2}>
                    <PlaceOutlined color="primary" />
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Địa chỉ
                      </Typography>
                      <Typography variant="body2">{settings.data.address}</Typography>
                    </Box>
                  </Stack>
                )}
                {settings.data.workingHours && (
                  <Stack direction="row" spacing={2}>
                    <ScheduleOutlined color="primary" />
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Giờ làm việc
                      </Typography>
                      <Typography variant="body2">{settings.data.workingHours}</Typography>
                    </Box>
                  </Stack>
                )}
                {!settings.data.hotline && !settings.data.email && !settings.data.address && (
                  <Typography variant="body2" color="text.secondary">
                    Thông tin liên hệ đang được cập nhật. Hãy để lại yêu cầu qua biểu mẫu để chúng
                    tôi kết nối với bạn.
                  </Typography>
                )}
              </Stack>
            )}
          </Paper>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 3, lineHeight: 1.8 }}>
            Đã tìm được mẫu yêu thích? Gửi yêu cầu ngay tại trang chi tiết để chúng tôi biết giao
            diện bạn đang quan tâm.
          </Typography>
          <MuiLink
            component={Link}
            href="/kho-giao-dien"
            underline="hover"
            sx={{ mt: 1, display: 'inline-block' }}
          >
            Khám phá kho giao diện →
          </MuiLink>
        </Box>
        <Paper variant="outlined" sx={{ p: { xs: 3, md: 4 } }}>
          <Typography component="h2" variant="h5" sx={{ mb: 3 }}>
            Kể chúng tôi nghe về dự án
          </Typography>
          <ContactForm />
        </Paper>
      </Box>
    </Container>
  );
}
