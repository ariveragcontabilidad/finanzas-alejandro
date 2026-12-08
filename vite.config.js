import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base relativa para que funcione igual en GitHub Pages, Vercel o una carpeta cualquiera.
export default defineConfig({
  base: './',
  plugins: [react()],
});
