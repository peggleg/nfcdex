import type { APIRoute } from 'astro';
import { sections } from '../lib/content';
import { sectionMarkdown } from '../lib/markdown';

export function getStaticPaths() {
  return Object.keys(sections).map((section) => ({ params: { section } }));
}

export const GET: APIRoute = ({ params }) => {
  const section = sections[params.section as string];
  if (!section) return new Response('Not found', { status: 404 });
  return new Response(sectionMarkdown(section), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
};
