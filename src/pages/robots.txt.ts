import type { APIRoute } from 'astro';
import { isPreviewMode } from '../lib/content';

export const GET: APIRoute = ({ site }) => {
  if (isPreviewMode()) {
    return new Response('User-agent: *\nDisallow: /\n', {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  const origin = site?.toString().replace(/\/$/, '') || 'https://zyreny.com';
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    'Disallow: /substack',
    '',
    `Sitemap: ${origin}/sitemap-index.xml`,
    '',
  ].join('\n');

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
