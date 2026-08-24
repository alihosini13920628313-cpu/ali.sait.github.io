import { research } from '@/lib/content';
import { DetailClient } from './DetailClient';

export const dynamicParams = false;

/**
 * `output: export` requires at least one param, so an empty collection falls back to a
 * reserved slug that simply renders the 404 page. As soon as data/research.json has entries,
 * real pages are generated automatically — no code change needed.
 */
export function generateStaticParams() {
  return research.length ? research.map((i) => ({ slug: i.slug })) : [{ slug: 'none' }];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = research.find((i) => i.slug === slug);
  if (!item) return { title: 'Not found' };
  const title = item.title.en || item.title.fa;
  const description = (item.description?.en || item.description?.fa || item.subtitle?.en || item.subtitle?.fa || '') as string;
  return {
    title,
    description,
    alternates: { canonical: `/research/${item.slug}/` },
    openGraph: { title, description, type: 'article', url: `/research/${item.slug}/` },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <DetailClient slug={slug} />;
}
