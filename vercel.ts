import type { VercelConfig } from '@vercel/config/v1';

export const config: VercelConfig = {
  framework: 'vite',
  installCommand: 'bun install',
  buildCommand: 'bun run build',
  outputDirectory: 'client/dist',
  devCommand: 'bun run dev:client',
  functions: {
    'api/**/*.ts': {
      runtime: '@vercel/node@5.8.17',
      maxDuration: 10,
    },
  },
  rewrites: [
    {
      source: '/((?!api/.*).*)',
      destination: '/index.html',
    },
  ],
};

export default config;
