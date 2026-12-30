import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  serverExternalPackages: ['@prisma/client', '.prisma/client'],
  outputFileTracingRoot: path.join(__dirname, '../..'),
  // Página pública de cobertura da base (o painel do backfill), estática em public/status.
  async rewrites() {
    return [{ source: '/status', destination: '/status/index.html' }];
  },
};

export default nextConfig;
