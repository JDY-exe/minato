import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'render-before-page-transition',
      apply: 'build',
      // Vite recreates the entry script tag; retain its render-blocking behavior.
      transformIndexHtml: {
        order: 'post',
        handler: (html) =>
          html.replace(/<script\b(?=[^>]*\btype="module")/g, '<script blocking="render"'),
      },
    },
  ],
});
