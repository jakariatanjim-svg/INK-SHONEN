import { defineConfig } from 'vite';

// Static site output for Cloudflare Pages: dist/ holds index.html, hashed
// files under assets/, and the public/ files (_headers, _redirects) as-is.
// allowedHosts lets the sandbox preview domain reach the dev server.
export default defineConfig({
  publicDir: 'public',
  server: {
    host: '0.0.0.0',
    allowedHosts: true,
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    target: 'es2022',
  },
});
