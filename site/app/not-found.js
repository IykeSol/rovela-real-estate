import Link from 'next/link';
import { PageHead } from '@/components/Parts';

export const metadata = { title: 'Page not found' };

export default function NotFound() {
  return <PageHead title="No house at this address."><p>The page may have moved, or the link has a mistake in it.</p><Link className="button gold" href="/">Go to the home page</Link></PageHead>;
}
