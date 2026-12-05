import { ThemeDetailContent } from '../../components/theme-detail-content';

export default async function ThemeDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ThemeDetailContent slug={slug} />;
}
