import type { APIRoute } from 'astro';
import { dinos, apiDino, getReference } from '../../../lib/content';

export function getStaticPaths() {
  return dinos.map((dino) => ({
    params: { section: dino.section, slug: dino.slug },
  }));
}

export const GET: APIRoute = ({ params }) => {
  const dino = dinos.find((d) => d.section === params.section && d.slug === params.slug);
  if (!dino) return new Response('Not found', { status: 404 });
  const ref = getReference(dino.slug);
  const body = {
    ...apiDino(dino),
    images: {
      model: {
        url: `https://nfcdex.com/images/models/${dino.slug}.webp`,
        alt: dino.alt,
        credit: 'NFCdex model render',
      },
      realWorld: {
        url: `https://nfcdex.com/images/references/${dino.slug}.webp`,
        caption: ref.caption,
        author: ref.author,
        license: ref.license,
        licenseUrl: ref.licenseUrl,
        sourceUrl: ref.sourceUrl,
      },
    },
  };
  return new Response(JSON.stringify(body, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
