import { defineConfig } from 'vite';

export default defineConfig({
  base: '/processownershipengine/',
  root: '.',
  publicDir: 'public',
  server: {
    port: 5173,
    open: true
  },
  build: {
    outDir: 'dist'
  }
});
