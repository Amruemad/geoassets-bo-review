import react from '@vitejs/plugin-react';
import { createReadStream, cpSync, existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

// The ArcGIS Maps SDK's own files (workers, fonts, icons, translations) are served by this app, not by Esri's CDN
// (D-066, NFR-012). They stay in node_modules: the dev server serves them from there under /arcgis-assets, and the
// build copies them into dist. Nothing is committed.
const ARCGIS_ASSETS = fileURLToPath(new URL('../node_modules/@arcgis/core/assets', import.meta.url));
const MIME: Record<string, string> = {
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.css': 'text/css',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.pbf': 'application/octet-stream',
};

function arcgisAssets(): Plugin {
  let outDir: string | null = null; // set for a real build only (a test run must not copy 60 MB)
  return {
    name: 'arcgis-assets',
    configResolved(config) {
      outDir = config.command === 'build' ? join(config.root, config.build.outDir) : null;
    },
    configureServer(server) {
      server.middlewares.use('/arcgis-assets', (req, res, next) => {
        const file = normalize(join(ARCGIS_ASSETS, decodeURIComponent((req.url ?? '/').split('?')[0]!)));
        if (!file.startsWith(ARCGIS_ASSETS) || !existsSync(file) || !statSync(file).isFile()) return next();
        res.setHeader('Content-Type', MIME[extname(file)] ?? 'application/octet-stream');
        createReadStream(file).pipe(res);
      });
    },
    closeBundle() {
      if (outDir && existsSync(join(ARCGIS_ASSETS, 'esri'))) cpSync(join(ARCGIS_ASSETS, 'esri'), join(outDir, 'arcgis-assets', 'esri'), { recursive: true });
    },
  };
}

export default defineConfig({
  plugins: [react(), arcgisAssets()],
  test: { setupFiles: ['./test/setup.ts'] },
  server: {
    port: 5173,
    // The API runs on port 3000 (npm run dev:server); set API_TARGET when it runs elsewhere (another service may hold 3000).
    // changeOrigin must stay false: the server's Origin check (D-083) compares Origin with the Host header, so the
    // proxy has to pass the browser's own Host (localhost:5173) through. The string shorthand turns it on.
    proxy: { '/api': { target: process.env.API_TARGET ?? 'http://127.0.0.1:3000', changeOrigin: false } },
  },
});
