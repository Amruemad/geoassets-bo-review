import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // The API runs on port 3000 (npm run dev:server).
    // changeOrigin must stay false: the server's Origin check (D-083) compares Origin with the Host header, so the
    // proxy has to pass the browser's own Host (localhost:5173) through. The string shorthand turns it on.
    proxy: { '/api': { target: 'http://127.0.0.1:3000', changeOrigin: false } },
  },
});
