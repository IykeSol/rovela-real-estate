import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Wake from '@/components/Wake';
import { address } from '@/lib/content';

export const metadata = {
  metadataBase: new URL(address),
  title: { default: 'Rovela Real Estate: buy, rent, sell or invest in Nigeria', template: '%s | Rovela Real Estate' },
  description: 'Tell Rovela what you want in your own words and get a first reply in seconds. Homes, land and offices in Nigeria.',
  icons: { icon: { url: '/images/icon.svg', type: 'image/svg+xml' } },
  openGraph: { siteName: 'Rovela Real Estate', type: 'website', locale: 'en_NG', images: ['/images/share.jpg'] },
  twitter: { card: 'summary_large_image' },
  formatDetection: { telephone: false },
};
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#013A31' };

export default function Layout({ children }) {
  return (
    <html lang="en-NG" data-scroll-behavior="smooth">
      <body>
        <link rel="preload" href="/fonts/federo-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <a className="skip" href="#main">Skip to the page</a>
        <Header />
        <main id="main" tabIndex="-1">{children}</main>
        <Footer />
        <Wake />
      </body>
    </html>
  );
}
