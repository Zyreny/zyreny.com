import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import sitemap from '@astrojs/sitemap';
import { remarkAlerts } from './src/lib/markdown/remark-alerts.ts';
import { remarkEmbeds } from './src/lib/markdown/remark-embeds.ts';
import { rehypeFigure } from './src/lib/markdown/rehype-figure.ts';

const isPreview = process.env.SITE_MODE === 'preview';

export default defineConfig({
  site: isPreview ? 'https://preview.zyreny.com' : 'https://zyreny.com',
  output: 'static',
  adapter: cloudflare({
    imageService: 'passthrough',
  }),
  session: {
    driver: 'memory',
  },
  i18n: {
    defaultLocale: 'zh-TW',
    locales: ['zh-TW'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  integrations: [
    sitemap({
      filter: (page) =>
        !page.includes('/admin') &&
        !page.includes('/substack') &&
        !page.includes('/api/'),
    }),
  ],
  markdown: {
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark',
      },
      wrap: true,
    },
    remarkPlugins: [remarkAlerts, remarkEmbeds],
    rehypePlugins: [rehypeFigure],
  },
  vite: {
    define: {
      'import.meta.env.SITE_MODE': JSON.stringify(
        isPreview ? 'preview' : 'production'
      ),
    },
  },
});
