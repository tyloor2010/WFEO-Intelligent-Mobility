import path from 'path';
import { mkdir, writeFile } from 'node:fs/promises';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin } from 'vite';

import runtimeErrorOverlay from '@replit/vite-plugin-runtime-error-modal';
import { resolveSiteUrl } from './site-config';

const rawPort = process.env.PORT;

if (!rawPort) {
  throw new Error(
    'PORT environment variable is required but was not provided.',
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

const basePath = process.env.BASE_PATH;

if (!basePath) {
  throw new Error(
    'BASE_PATH environment variable is required but was not provided.',
  );
}

const siteUrl = resolveSiteUrl(process.env.VITE_SITE_URL);
const publicRoutes = [
  '/',
  '/about',
  '/problem',
  '/solution',
  '/sustainability',
  '/platform',
  '/engineering',
  '/architecture',
  '/cost-efficiency',
  '/scalability',
  '/technology',
  '/future',
  '/contact',
  '/team',
  '/privacy',
  '/terms',
  '/prototype',
  '/prototype/journey-planner',
  '/prototype/traffic',
  '/prototype/incidents',
  '/prototype/driver-safety',
  '/prototype/road-conditions',
  '/prototype/fleet',
  '/dashboard',
];

function productionMetadataPlugin(): Plugin {
  return {
    name: 'wfeo-production-metadata',
    apply: 'build',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html
          .replaceAll('__WFEO_OG_IMAGE__', `${siteUrl}/og-image.jpg`)
          .replaceAll('__WFEO_SITE_URL__', siteUrl)
          .replace(
            '<!-- WFEO_CANONICAL -->',
            `<link rel="canonical" href="${siteUrl}/" />`,
          );
      },
    },
    async closeBundle() {
      const outputDirectory = path.resolve(import.meta.dirname, 'dist/public');
      const urls = publicRoutes
        .map((route) => {
          const url = route === '/' ? `${siteUrl}/` : `${siteUrl}${route}`;
          const priority = route === '/' ? '1.0' : '0.6';
          return `  <url><loc>${url}</loc><changefreq>weekly</changefreq><priority>${priority}</priority></url>`;
        })
        .join('\n');
      const sitemap = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        urls,
        '</urlset>',
        '',
      ].join('\n');
      const robots = [
        'User-agent: *',
        'Allow: /',
        `Sitemap: ${siteUrl}/sitemap.xml`,
        '',
      ].join('\n');

      await mkdir(outputDirectory, { recursive: true });
      await Promise.all([
        writeFile(path.join(outputDirectory, 'robots.txt'), robots, 'utf8'),
        writeFile(path.join(outputDirectory, 'sitemap.xml'), sitemap, 'utf8'),
      ]);
    },
  };
}

export default defineConfig({
  base: basePath,
  plugins: [
    productionMetadataPlugin(),
    react(),
    tailwindcss({ optimize: false }),
    runtimeErrorOverlay(),
    ...(process.env.NODE_ENV !== 'production' &&
    process.env.REPL_ID !== undefined
      ? [
          await import('@replit/vite-plugin-cartographer').then((m) =>
            m.cartographer({
              root: path.resolve(import.meta.dirname, '..'),
            }),
          ),
          await import('@replit/vite-plugin-dev-banner').then((m) =>
            m.devBanner(),
          ),
        ]
      : []),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
      '@assets': path.resolve(
        import.meta.dirname,
        '..',
        '..',
        'attached_assets',
      ),
    },
    dedupe: ['react', 'react-dom'],
  },
  root: path.resolve(import.meta.dirname),
  build: {
    outDir: path.resolve(import.meta.dirname, 'dist/public'),
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/leaflet/') || id.includes('/leaflet-src.js')) {
            return 'maps';
          }
          if (id.includes('/node_modules/recharts/') || id.includes('/node_modules/d3-')) {
            return 'charts';
          }
        },
      },
    },
  },
  server: {
    port,
    strictPort: true,
    host: '0.0.0.0',
    allowedHosts: true,
    fs: {
      strict: true,
    },
  },
  preview: {
    port,
    host: '0.0.0.0',
    allowedHosts: true,
  },
});
