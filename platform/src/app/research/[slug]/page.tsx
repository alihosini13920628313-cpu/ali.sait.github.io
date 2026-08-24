import { ContentDetail, buildDetailMetadata } from '@/components/content/ContentDetail';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return buildDetailMetadata('RESEARCH', slug, '/research');
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ContentDetail type="RESEARCH" slug={slug} base="/research" crumbLabel="تحقیقات" />;
}
