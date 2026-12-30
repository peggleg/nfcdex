import {
  dinos,
  sections,
  SITE,
  getDinosForSection,
  getEra,
  getReference,
  type Dino,
  type Section,
} from './content';

const abs = (path: string) => new URL(path, SITE.url).href;

function dinoLine(d: Dino): string {
  return `${d.period}, ${d.diet.toLowerCase()}. Length: ${d.length}. Weight: ${d.weight}.`;
}

export function dinoMarkdown(d: Dino): string {
  const ref = getReference(d.slug);
  const era = getEra(d.era);
  const canonical = abs(`/${d.section}/${d.slug}/`);
  const lines: string[] = [];

  lines.push(`# ${d.name} (${d.scientificName})`, '');
  lines.push(`> ${d.intro}`, '');
  lines.push(`- Canonical page: ${canonical}`);
  lines.push(`- Collection: ${sections[d.section]?.title ?? d.section}`);
  lines.push(`- Chibi model image: ${abs(`/images/models/${d.slug}.webp`)}`);
  lines.push('');

  lines.push('## Quick facts', '');
  lines.push(`- Lived when: ${d.lived} (${d.period})`);
  lines.push(`- Where: ${d.where}`);
  lines.push(`- Length: ${d.length}`);
  lines.push(`- Weight: ${d.weight}`);
  lines.push(`- Diet: ${d.diet}${d.dietNote ? ` (${d.dietNote})` : ''}`);
  lines.push(`- Group: ${d.group}${d.isDinosaur ? '' : ' (not a true dinosaur)'}`);
  lines.push(`- Say it: ${d.say}`);
  lines.push(`- Name means: ${d.meaning}`);
  lines.push('');

  lines.push('## Wow facts', '');
  for (const fact of d.wowFacts) {
    lines.push(`- ${fact.title}: ${fact.text}`);
  }
  lines.push('');

  lines.push('## How big?', '', d.sizeCompare, '', "These comparisons are rough. Scientists' estimates vary.", '');

  lines.push('## Where in time', '');
  lines.push(`${d.lived}. The ${era.label} lasted from ${era.start} to ${era.end} million years ago.`, '');

  lines.push('## Real-world picture', '');
  lines.push(`- Caption: ${ref.caption}`);
  lines.push(`- Artist: ${ref.author}`);
  lines.push(`- Licence: ${ref.license}${ref.licenseUrl ? ` (${ref.licenseUrl})` : ''}`);
  lines.push(`- Source: ${ref.sourceUrl}`);
  lines.push(`- Image: ${abs(`/images/references/${d.slug}.webp`)}`);
  lines.push('');

  lines.push('## Sources', '');
  for (const source of d.sources) {
    lines.push(`- [${source.label}](${source.url})`);
  }
  lines.push('');

  lines.push('## More', '');
  lines.push(`- All dinosaurs (HTML): ${abs(`/${d.section}/`)}`);
  lines.push(`- All dinosaurs (Markdown): ${abs(`/${d.section}.md`)}`);
  lines.push(`- Picture credits: ${abs('/credits/')}`);
  lines.push('');

  lines.push(`Model render credit: NFCdex. Markdown version of ${canonical}.`);
  lines.push('');
  return lines.join('\n');
}

export function homeMarkdown(): string {
  const total = dinos.length;
  return `# NFCdex

> Tap a tag. Meet a dinosaur.

NFCdex is a kid-friendly field guide for NFC-tagged chibi prehistoric animal models. Each model has a small NFC tag in its base that opens its own page at ${abs('/dinos/')}.

## How it works

1. The NFC tag is built into the round base of the model.
2. Hold the top of your phone near the base for a second. No app is needed.
3. Your phone opens the dinosaur's page with quick facts, stories and pictures.

## Dinosaurs (Collection 01)

${total} prehistoric animals, from tiny feathery hunters to towering plant-eaters. A few are famous neighbours that lived alongside the dinosaurs.

- All dinosaurs (Markdown): ${abs('/dinos.md')}
- All dinosaurs (HTML): ${abs('/dinos/')}
- Picture credits: ${abs('/credits.md')}
- Full text of every dinosaur page: ${abs('/llms-full.txt')}
- LLM index: ${abs('/llms.txt')}

## Data

- JSON index: ${abs('/api/dinos.json')}
- JSON for one dinosaur: ${abs('/api/dinos/t-rex.json')}
- Sitemap: ${abs('/sitemap.xml')}
- Content policy (robots.txt): ${abs('/robots.txt')}

Canonical page: ${abs('/')}
`;
}

export function sectionMarkdown(section: Section): string {
  const items = getDinosForSection(section.slug);
  const lines: string[] = [];
  lines.push(`# ${section.headline}`, '');
  lines.push(`> ${section.blurb}`, '');
  lines.push(`- Canonical page: ${abs(`/${section.slug}/`)}`);
  lines.push(`- Collection: ${section.collection}`);
  lines.push(`- Number of entries: ${items.length}`);
  lines.push('');

  lines.push('## Entries', '');
  for (const d of items) {
    lines.push(
      `- [${d.name}](${abs(`/${d.section}/${d.slug}.md`)}) (${d.scientificName}): ${dinoLine(d)}${d.isDinosaur ? '' : ' Not a true dinosaur.'} [HTML page](${abs(`/${d.section}/${d.slug}/`)})`,
    );
  }
  lines.push('');

  lines.push('## Other formats', '');
  lines.push(`- Full text of every entry: ${abs('/llms-full.txt')}`);
  lines.push(`- LLM index: ${abs('/llms.txt')}`);
  lines.push(`- JSON index: ${abs(`/api/${section.slug}.json`)}`);
  lines.push('');
  return lines.join('\n');
}

export function creditsMarkdown(): string {
  const items = [...dinos].sort((a, b) => a.number - b.number);
  const lines: string[] = [];
  lines.push('# NFCdex picture credits', '');
  lines.push(
    '> The chibi models are our own NFCdex renders. The real-world pictures are openly licensed artworks by palaeoartists and illustrators, shared through Wikimedia Commons.',
    '',
  );
  lines.push(`- Canonical page: ${abs('/credits/')}`, '');
  lines.push('## Model renders', '');
  lines.push('Chibi model renders: copyright NFCdex.', '');
  lines.push('## Real-world pictures', '');
  for (const d of items) {
    const ref = getReference(d.slug);
    const licence = ref.licenseUrl ? `[${ref.license}](${ref.licenseUrl})` : ref.license;
    lines.push(
      `- ${d.name} (${d.scientificName}), ${abs(`/${d.section}/${d.slug}/`)}: "${ref.caption}" by ${ref.author}, licensed under ${licence}. [Source](${ref.sourceUrl}).`,
    );
  }
  lines.push('');
  return lines.join('\n');
}

export function llmsIndex(): string {
  const lines: string[] = [];
  lines.push('# NFCdex', '');
  lines.push(
    '> A kid-friendly field guide for NFC-tagged chibi prehistoric animal models. Each model opens a page with quick facts, stories and openly licensed pictures.',
    '',
  );
  lines.push(`Canonical site: ${abs('/')}`);
  lines.push(`Content policy: search=yes, ai-input=yes, ai-train=no (${abs('/robots.txt')})`);
  lines.push('');

  lines.push('## Start here', '');
  lines.push(`- [Home](${abs('/index.md')}): how the NFC tap works and what is on the site.`);
  lines.push(`- [All dinosaurs](${abs('/dinos.md')}): index of all ${dinos.length} prehistoric animals.`);
  lines.push(`- [Picture credits](${abs('/credits.md')}): model render and reference image credits.`);
  lines.push(`- [Full text](${abs('/llms-full.txt')}): every dinosaur page in one Markdown file.`);
  lines.push('');

  lines.push('## Dinosaurs', '');
  for (const d of [...dinos].sort((a, b) => a.number - b.number)) {
    lines.push(
      `- [${d.name}](${abs(`/${d.section}/${d.slug}.md`)}): ${d.scientificName}. ${dinoLine(d)} ${d.intro}`,
    );
  }
  lines.push('');

  lines.push('## Data', '');
  lines.push(`- [Dinosaur JSON index](${abs('/api/dinos.json')}): all ${dinos.length} entries with facts, sources and image URLs.`);
  lines.push(`- [Single dinosaur JSON](${abs('/api/dinos/t-rex.json')}): example entry, replace the slug for others.`);
  lines.push(`- [Sitemap](${abs('/sitemap.xml')}): all HTML pages.`);
  lines.push(`- [LLM index](${abs('/llms.txt')}): this file.`);
  lines.push('');
  return lines.join('\n');
}

export function llmsFull(): string {
  const header = [
    '# NFCdex: full text',
    '',
    '> Every dinosaur page on NFCdex in one Markdown file. HTML versions are at https://nfcdex.com/dinos/<slug>/.',
    '',
  ].join('\n');
  const body = [...dinos]
    .sort((a, b) => a.number - b.number)
    .map((d) => dinoMarkdown(d).trim())
    .join('\n\n---\n\n');
  return `${header}\n${body}\n`;
}
