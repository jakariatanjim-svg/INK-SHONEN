import { defineConfig } from 'vite';

// Static site output for Cloudflare Pages: dist/ holds index.html, hashed
// files under assets/, and the public/ files (_headers, _redirects) as-is.
export default defineConfig({
  publicDir: 'public',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    target: 'es2022',
  },
});
