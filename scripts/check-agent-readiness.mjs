import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const problems = [];
const fail = (msg) => problems.push(msg);

if (!fs.existsSync(dist)) {
  console.error('No dist/ folder. Run `npm run build` first.');
  process.exit(1);
}

const readDist = (rel) => fs.readFileSync(path.join(dist, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(dist, rel));

const dinos = JSON.parse(fs.readFileSync(path.join(root, 'src/data/dinos.json'), 'utf8'));

// robots.txt and headers
const robots = readDist('robots.txt');
if (!robots.includes('Content-Signal: search=yes, ai-input=yes, ai-train=no')) fail('robots.txt missing Content-Signal');
for (const ua of ['OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'GPTBot', 'ClaudeBot', 'Google-Extended']) {
  if (!robots.includes(`User-agent: ${ua}`)) fail(`robots.txt missing group for ${ua}`);
}
if (!robots.includes('Sitemap: https://nfcdex.com/sitemap.xml')) fail('robots.txt missing Sitemap line');

const headers = readDist('_headers');
if (!headers.includes('Content-Signal: search=yes, ai-input=yes, ai-train=no')) fail('_headers missing Content-Signal header');
if (!headers.includes('text/markdown; charset=utf-8')) fail('_headers missing Markdown Content-Type rule');

// Markdown + LLM files
for (const rel of ['index.md', 'dinos.md', 'credits.md', 'llms.txt', 'llms-full.txt']) {
  if (!exists(rel)) fail(`missing dist/${rel}`);
  else if (!readDist(rel).trim()) fail(`empty dist/${rel}`);
}

const llms = exists('llms.txt') ? readDist('llms.txt') : '';
const full = exists('llms-full.txt') ? readDist('llms-full.txt') : '';
const dinosMd = exists('dinos.md') ? readDist('dinos.md') : '';
const creditsMd = exists('credits.md') ? readDist('credits.md') : '';

let checked = 0;
for (const d of dinos) {
  const mdRel = `${d.section}/${d.slug}.md`;
  const htmlRel = `${d.section}/${d.slug}/index.html`;
  const canonical = `https://nfcdex.com/${d.section}/${d.slug}/`;
  if (!exists(mdRel)) { fail(`missing dist/${mdRel}`); continue; }
  const md = readDist(mdRel);
  if (!md.includes(`# ${d.name} (`)) fail(`${mdRel}: missing H1 title`);
  if (!md.includes(canonical)) fail(`${mdRel}: missing canonical URL`);
  if (!md.includes('## Quick facts')) fail(`${mdRel}: missing quick facts`);
  if (!md.includes('## Sources')) fail(`${mdRel}: missing sources`);
  if (md.includes('\u2014')) fail(`${mdRel}: contains an em dash`);
  if (!llms.includes(`https://nfcdex.com/${mdRel}`)) fail(`llms.txt missing link to ${mdRel}`);
  if (!dinosMd.includes(`https://nfcdex.com/${mdRel}`)) fail(`dinos.md missing link to ${mdRel}`);
  if (!creditsMd.includes(canonical)) fail(`credits.md missing entry for ${d.slug}`);
  if (!full.includes(`# ${d.name} (`)) fail(`llms-full.txt missing ${d.slug}`);
  if (!exists(htmlRel)) fail(`missing dist/${htmlRel}`);
  else {
    const html = readDist(htmlRel);
    if (!html.includes('rel="alternate" type="text/markdown"')) fail(`${htmlRel}: missing markdown alternate link`);
    if (!html.includes(`href="/${mdRel}"`)) fail(`${htmlRel}: markdown alternate href mismatch`);
  }
  checked += 1;
}
if (checked !== 35) fail(`expected to check 35 dino markdown files, checked ${checked}`);

for (const [htmlRel, mdHref] of [
  ['index.html', '/index.md'],
  ['dinos/index.html', '/dinos.md'],
  ['credits/index.html', '/credits.md'],
]) {
  if (!exists(htmlRel)) { fail(`missing dist/${htmlRel}`); continue; }
  const html = readDist(htmlRel);
  if (!html.includes('rel="alternate" type="text/markdown"')) fail(`${htmlRel}: missing markdown alternate link`);
  if (!html.includes(`href="${mdHref}"`)) fail(`${htmlRel}: markdown alternate href should be ${mdHref}`);
}

// HTML sitemap should stay HTML-only
const sitemap = readDist('sitemap.xml');
const locs = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
if (locs.length !== 38) fail(`sitemap should have 38 HTML URLs, found ${locs.length}`);
if (locs.some((l) => /\.(md|txt)$/.test(l))) fail('sitemap should only list HTML pages');
if (locs.some((l) => !l.startsWith('https://nfcdex.com/'))) fail('sitemap has a non-production URL');

if (problems.length === 0) {
  console.log(`Agent readiness files OK: robots + headers, 35 dino Markdown pages, index/section/credits Markdown, llms.txt, llms-full.txt, alternate links and ${locs.length}-URL HTML sitemap.`);
} else {
  console.error(`Agent readiness check failed (${problems.length}):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
