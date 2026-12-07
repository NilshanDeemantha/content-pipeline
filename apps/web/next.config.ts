import type { NextConfig } from 'next';

const apiOrigin = process.env.API_ORIGIN ?? 'http://localhost:4000';

const config: NextConfig = {
  transpilePackages: ['@upview/shared'],
  // The /api rewrite proxies uploads; Next cuts proxied bodies at 10 MB by default (videos may be 50 MB;
  // a bit of headroom so slightly-too-big files reach the API and get its clear 400).
  experimental: { proxyClientMaxBodySize: '60mb' },
  // The browser only sees one origin: no CORS, and the httpOnly cookie works as in a single app.
  // A common typo: /user goes to the Users page (Lead) or its "Not allowed" page (others), not a 404.
  async redirects() {
    return [{ source: '/user', destination: '/users', permanent: false }];
  },
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${apiOrigin}/api/:path*` }];
  },
};

export default config;
