import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import {generateIcsFromRequestUrl} from './src/utils/calendarFeed.ts';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'calendar-ics-dev-endpoint',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const rawUrl = req.url || '';
            if (
              !rawUrl.startsWith('/api/cal/') &&
              !rawUrl.startsWith('/api/calendar.ics')
            ) {
              next();
              return;
            }
            const method = (req.method || 'GET').toUpperCase();
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
            if (method === 'OPTIONS') {
              res.statusCode = 204;
              res.end();
              return;
            }
            const ics = generateIcsFromRequestUrl(rawUrl);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
            res.setHeader(
              'Content-Disposition',
              'inline; filename="plan-preventivo-unitec.ics"'
            );
            res.setHeader(
              'Content-Length',
              String(Buffer.byteLength(ics, 'utf8'))
            );
            if (method === 'HEAD') {
              res.end();
              return;
            }
            res.end(ics);
          });
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
