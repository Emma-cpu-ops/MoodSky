import { defineConfig } from 'vite';

export default defineConfig(({ command }) => ({
  root: '.',
  base: command === 'build' && process.env.GITHUB_ACTIONS ? '/MoodSky/' : '/',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: '/index.html',
        styles: '/styles.css',
      },
      output: {
        entryFileNames: 'assets/[name].js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: '[name].[ext]',
      },
    },
  },
  server: {
    host: true,
    port: 5173,
  },
}));