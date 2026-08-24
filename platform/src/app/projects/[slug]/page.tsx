import { ContentDetail, buildDetailMetadata } from '@/components/content/ContentDetail';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return buildDetailMetadata('PROJECT', slug, '/projects');
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ContentDetail type="PROJECT" slug={slug} base="/projects" crumbLabel="پروژه‌ها" />;
}
