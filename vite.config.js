import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative assets work on GitHub Pages whether this site is hosted
// in a project subdirectory or at the account's root domain.
export default defineConfig({
  plugins: [react()],
  base: './',
});
