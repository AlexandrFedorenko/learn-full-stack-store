const API_URL = process.env.API_INTERNAL_URL ?? 'http://localhost:4000';
const api = new URL(API_URL);

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  transpilePackages: ['@store/shared'],
  // Browser talks to the NestJS API through the same origin → first-party cookies, no CORS
  async rewrites() {
    return [
      { source: '/api/:path*', destination: `${API_URL}/api/:path*` },
      { source: '/uploads/:path*', destination: `${API_URL}/uploads/:path*` },
    ];
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'images.pexels.com' },
      { protocol: api.protocol.replace(':', ''), hostname: api.hostname, port: api.port, pathname: '/uploads/**' },
      { protocol: 'http', hostname: 'localhost', port: '4000', pathname: '/uploads/**' },
    ],
  },
};

export default nextConfig;
