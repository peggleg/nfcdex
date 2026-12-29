import dinosData from '../data/dinos.json';
import sectionsData from '../data/sections.json';
import referencesData from '../data/references.json';
import colorsData from '../data/colors.json';
import erasData from '../data/eras.json';

export interface WowFact {
  emoji: string;
  title: string;
  text: string;
}

export interface Source {
  label: string;
  url: string;
}

export interface Dino {
  number: number;
  section: string;
  slug: string;
  name: string;
  scientificName: string;
  say: string;
  meaning: string;
  group: string;
  isDinosaur: boolean;
  period: string;
  era: string;
  lived: string;
  diet: string;
  dietNote?: string;
  length: string;
  weight: string;
  where: string;
  alt: string;
  intro: string;
  wowFacts: WowFact[];
  sizeCompare: string;
  sources: Source[];
  extraModel?: {
    image: string;
    label: string;
    alt: string;
  };
}

export interface Section {
  slug: string;
  title: string;
  collection: string;
  headline: string;
  blurb: string;
  emoji: string;
}

export interface Reference {
  title: string;
  author: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
  caption: string;
}

export interface Era {
  id: string;
  label: string;
  start: number;
  end: number;
  color: string;
  tint: string;
}

export interface Swatch {
  base: string;
  tint: string;
  pop: string;
  deep: string;
}

export const dinos = dinosData as Dino[];
export const sections = sectionsData as Record<string, Section>;
export const references = referencesData as Record<string, Reference>;
export const colors = colorsData as Record<string, Swatch>;
export const eras = erasData as Era[];

export const SITE = {
  name: 'NFCdex',
  url: 'https://nfcdex.com',
  tagline: 'Tap a tag. Meet a dinosaur.',
};

export function getDino(slug: string): Dino {
  const dino = dinos.find((d) => d.slug === slug);
  if (!dino) throw new Error(`Unknown dino: ${slug}`);
  return dino;
}

export function getSection(slug: string): Section {
  const section = sections[slug];
  if (!section) throw new Error(`Unknown section: ${slug}`);
  return section;
}

export function getDinosForSection(slug: string): Dino[] {
  return dinos.filter((d) => d.section === slug).sort((a, b) => a.number - b.number);
}

export function getReference(slug: string): Reference {
  const ref = references[slug];
  if (!ref) throw new Error(`Missing reference: ${slug}`);
  return ref;
}

export function getSwatch(slug: string): Swatch {
  const swatch = colors[slug];
  if (!swatch) throw new Error(`Missing colour: ${slug}`);
  return swatch;
}

export function getEra(id: string): Era {
  const era = eras.find((e) => e.id === id);
  if (!era) throw new Error(`Unknown era: ${id}`);
  return era;
}

export function dietEmoji(diet: string): string {
  if (diet === 'Meat-eater') return '🥩';
  if (diet === 'Plant-eater') return '🌿';
  return '🍽️';
}

export function periodEmoji(era: string): string {
  switch (era) {
    case 'devonian':
      return '🐟';
    case 'permian':
      return '⛵';
    case 'triassic':
      return '🌅';
    case 'jurassic':
      return '🌳';
    case 'cretaceous':
      return '🌋';
    case 'paleocene':
      return '🌴';
    default:
      return '🕰️';
  }
}

export function neighbours(slug: string, count = 4): Dino[] {
  const current = getDino(slug);
  const sameEra = dinos.filter((d) => d.slug !== slug && d.era === current.era);
  const sameDiet = dinos.filter((d) => d.slug !== slug && d.era !== current.era && d.diet === current.diet);
  const rest = dinos.filter((d) => d.slug !== slug);
  const picks = [...sameEra.slice(0, 2), ...sameDiet.slice(0, 2), ...rest];
  const seen = new Set<string>();
  const out: Dino[] = [];
  for (const d of picks) {
    if (seen.has(d.slug)) continue;
    seen.add(d.slug);
    out.push(d);
    if (out.length === count) break;
  }
  return out;
}

export function apiDino(d: Dino) {
  return {
    number: d.number,
    slug: d.slug,
    section: d.section,
    name: d.name,
    scientificName: d.scientificName,
    pronunciation: d.say,
    nameMeaning: d.meaning,
    group: d.group,
    isDinosaur: d.isDinosaur,
    period: d.period,
    era: d.era,
    lived: d.lived,
    diet: d.diet,
    dietNote: d.dietNote ?? null,
    length: d.length,
    weight: d.weight,
    where: d.where,
    intro: d.intro,
    wowFacts: d.wowFacts,
    sizeCompare: d.sizeCompare,
    url: `https://nfcdex.com/${d.section}/${d.slug}/`,
    image: `https://nfcdex.com/images/models/${d.slug}.webp`,
    extraModels: d.extraModel
      ? [
          {
            image: `https://nfcdex.com/images/models/${d.extraModel.image}.webp`,
            label: d.extraModel.label,
            alt: d.extraModel.alt,
          },
        ]
      : [],
    sources: d.sources,
  };
}
