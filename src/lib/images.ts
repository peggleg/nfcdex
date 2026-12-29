import type { ImageMetadata } from 'astro';

const modelFiles = import.meta.glob('../assets/models/*.png', {
  eager: true,
  import: 'default',
}) as Record<string, ImageMetadata>;

const refFiles = import.meta.glob('../assets/refs/*.webp', {
  eager: true,
  import: 'default',
}) as Record<string, ImageMetadata>;

export function modelImage(slug: string): ImageMetadata {
  const img = modelFiles[`../assets/models/${slug}.png`];
  if (!img) throw new Error(`No model render found for ${slug}`);
  return img;
}

export function refImage(slug: string): ImageMetadata {
  const img = refFiles[`../assets/refs/${slug}.webp`];
  if (!img) throw new Error(`No reference image found for ${slug}`);
  return img;
}
