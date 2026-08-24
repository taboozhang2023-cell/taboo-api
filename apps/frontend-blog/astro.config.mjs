// @ts-check
import { defineConfig } from 'astro/config';
import node from '@astrojs/node'; // 替换为 node 适配器

import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';

// https://astro.build/config
export default defineConfig({
  output: 'server',
  adapter: node({
    mode: 'standalone' // 独立运行模式
  }),
  vite: {
    plugins: [tailwindcss()]
  },
  integrations: [react()],
  server: {
    port: 3000
  }
});