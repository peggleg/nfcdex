import type { APIRoute } from 'astro';
import { dinos, sections } from '../lib/content';

export const GET: APIRoute = ({ site }) => {
  const base = (site ?? new URL('https://nfcdex.com')).href.replace(/\/$/, '');
  const paths = [
    '/',
    '/credits/',
    '/cookies/',
    ...Object.keys(sections).map((slug) => `/${slug}/`),
    ...dinos.map((d) => `/${d.section}/${d.slug}/`),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `  <url><loc>${base}${p}</loc></url>`).join('\n')}
</urlset>
`;
  return new Response(body, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
