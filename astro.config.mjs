import { defineConfig } from 'astro/config';
import { existsSync } from 'node:fs';

// Helyben és a Vercel Functionben ugyanaz az API fut. A buildhez nem kell titok.
function api(server) {
  if (!process.env.VERCEL && existsSync('.env.local')) process.loadEnvFile('.env.local');
  server.middlewares.use('/api/engine', async (req, res, next) => {
    try {
      const {default: handle} = await import('./api/engine.js');
      await handle(req, res);
    } catch (error) { next(error); }
  });
}

export default defineConfig({
  output: 'static',
  build: { inlineStylesheets: 'never' },
  devToolbar: { enabled: false },
  vite: {
    build: { assetsInlineLimit: 0 },
    plugins: [{ name: 'civis-api-local', configureServer: api }]
  }
});
