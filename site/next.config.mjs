const dev = process.env.NODE_ENV === 'development';

// Next.js puts small scripts inside each page, so 'unsafe-inline' is needed while the pages are static.
const csp = [
  "default-src 'self'", "img-src 'self' data:", "style-src 'self' 'unsafe-inline'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
  "font-src 'self'", `connect-src 'self'${dev ? ' ws:' : ''}`,
  "object-src 'none'", "frame-ancestors 'none'", "base-uri 'none'", "form-action 'self'",
].join('; ');

/** @type {import('next').NextConfig} */
export default {
  poweredByHeader: false,
  async headers() {
    return [
      { source: '/:path*', headers: [
        { key: 'Content-Security-Policy', value: csp },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ...(dev ? [] : [{ key: 'Strict-Transport-Security', value: 'max-age=31536000' }]),
      ] },
      { source: '/:folder(images|fonts)/:file*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] },
    ];
  },
  async redirects() {
    return [{ source: '/privacy.html', destination: '/privacy', permanent: true }];
  },
};
