import type { APIRoute } from 'astro';
import { sections, getDinosForSection, apiDino } from '../../lib/content';

export function getStaticPaths() {
  return Object.keys(sections).map((section) => ({ params: { section } }));
}

export const GET: APIRoute = ({ params }) => {
  const slug = params.section as string;
  const section = sections[slug];
  const items = getDinosForSection(slug).map(apiDino);
  const body = {
    section: section.slug,
    title: section.title,
    count: items.length,
    dinos: items,
  };
  return new Response(JSON.stringify(body, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
