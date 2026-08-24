import { ContentDetail, buildDetailMetadata } from '@/components/content/ContentDetail';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return buildDetailMetadata('TUTORIAL', slug, '/tutorials');
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ContentDetail type="TUTORIAL" slug={slug} base="/tutorials" crumbLabel="آموزش‌ها" />;
}
