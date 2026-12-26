import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  // lets phones on the home network load dev scripts (next dev only)
  allowedDevOrigins: ['192.168.178.*'],
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
