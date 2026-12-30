import type { APIRoute } from 'astro';
import { dinos } from '../../lib/content';
import { dinoMarkdown } from '../../lib/markdown';

export function getStaticPaths() {
  return dinos.map((dino) => ({
    params: { section: dino.section, slug: dino.slug },
  }));
}

export const GET: APIRoute = ({ params }) => {
  const dino = dinos.find((d) => d.section === params.section && d.slug === params.slug);
  if (!dino) return new Response('Not found', { status: 404 });
  return new Response(dinoMarkdown(dino), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
};
