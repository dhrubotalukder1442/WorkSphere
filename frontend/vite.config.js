import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Enable React and Tailwind CSS v4 Vite plugins
  plugins: [react(), tailwindcss()],
});