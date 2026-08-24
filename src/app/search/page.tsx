import { SearchClient } from './SearchClient';

export const metadata = {
  title: 'Search',
  description: 'Search projects, research, articles, programs and resources.',
  alternates: { canonical: '/search/' },
};

export default function Page() { return <SearchClient />; }
