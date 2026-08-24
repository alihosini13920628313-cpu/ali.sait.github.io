import { ContentDetail, buildDetailMetadata } from '@/components/content/ContentDetail';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return buildDetailMetadata('ARTICLE', slug, '/articles');
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ContentDetail type="ARTICLE" slug={slug} base="/articles" crumbLabel="مقالات" />;
}
