import Link from 'next/link';
import { pages, phone } from '@/lib/content';
import Mail from './Mail';
import Apps from './Apps';

export default function Footer() {
  return (
    <footer>
      <div className="foot-brand">
        <img src="/images/logo-light.webp" width="1110" height="545" loading="lazy" alt="Rovela" />
        <p>Rovela Real Estate, Nigeria.</p>
        <a href={phone.link}>{phone.shown}</a>
        <Mail />
        <Apps />
      </div>
      <nav aria-label="Footer">
        {pages.map((p) => <Link key={p.href} href={p.href}>{p.name}</Link>)}
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
      </nav>
      <p className="credit">Photos by photographers on <a href="https://unsplash.com">Unsplash</a>. They show a style of place, not current listings.</p>
    </footer>
  );
}
