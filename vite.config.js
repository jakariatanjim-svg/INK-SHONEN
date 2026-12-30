import { defineConfig } from 'vite';

// Allow the sandbox preview host to reach the dev server.
export default defineConfig({
  server: {
    allowedHosts: true,
  },
  preview: {
    allowedHosts: true,
  },
});
