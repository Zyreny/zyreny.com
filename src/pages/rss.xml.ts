import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { getEntrySlug, getVisibleArticles } from '../lib/content';
import { siteSettings } from '../lib/settings';

export const GET: APIRoute = async (context) => {
  const articles = await getVisibleArticles();
  const site = context.site ?? new URL('https://zyreny.com');

  return rss({
    title: siteSettings.title,
    description: siteSettings.description,
    site,
    items: articles.map((article) => {
      const slug = getEntrySlug(article);
      return {
        title: article.data.title,
        pubDate: article.data.date,
        description: article.data.summary,
        link: `/articles/${slug}/`,
        categories: article.data.tags,
      };
    }),
    customData: '<language>zh-tw</language>',
  });
};
