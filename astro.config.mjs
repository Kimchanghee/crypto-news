import { defineConfig } from 'astro/config';
import rehypeResponsiveContent from './src/lib/rehype-responsive-content.mjs';

export default defineConfig({
  site: 'https://dailycryptonews.online',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  compressHTML: true,
  devToolbar: { enabled: false },
  markdown: { rehypePlugins: [rehypeResponsiveContent] },
});
