import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Keep checks isolated when another worker owns the default development cache.
  distDir: process.env.WEBSTORE_NEXT_OUTPUT_DIR || '.next',
};

export default nextConfig;
