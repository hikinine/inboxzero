import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  serverExternalPackages: ['@prisma/client', '.prisma/client'],
  outputFileTracingRoot: path.join(__dirname, '../..'),
  // O explorador é um SPA estático (public/explorer) que fala com /api/x/* (sessão).
  async rewrites() {
    return [{ source: '/explorer', destination: '/explorer/index.html' }];
  },
};

export default nextConfig;
