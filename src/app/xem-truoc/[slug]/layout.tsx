import PreviewLayout from '@/features/preview/presentation/pages/preview-layout';

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <PreviewLayout>{children}</PreviewLayout>;
}
