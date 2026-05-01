import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: '500mb',
    },
  },
  // Increase the body size limit for API routes
  api: {
    bodyParser: false,
    responseLimit: false,
  },
} as NextConfig;

export default nextConfig;
