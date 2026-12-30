import crypto from 'node:crypto';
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
for (const rel of ['api-catalog', 'service-desc', 'describedby', 'alternate']) {
  if (!headers.includes(`rel="${rel}"`)) fail(`_headers missing Link rel="${rel}"`);
}
if (!headers.includes('Content-Type: application/linkset+json')) fail('_headers missing api-catalog Content-Type');

// Technical groundwork files
for (const rel of [
  '.well-known/api-catalog',
  '.well-known/agent-skills/index.json',
  '.well-known/agent-skills/nfcdex/SKILL.md',
  'openapi.json',
  'status.json',
  'auth.md',
]) {
  if (!exists(rel)) fail(`missing dist/${rel}`);
}

if (exists('.well-known/api-catalog')) {
  try {
    const catalog = JSON.parse(readDist('.well-known/api-catalog'));
    const entry = catalog.linkset?.[0];
    if (!entry || !Array.isArray(catalog.linkset)) fail('api-catalog: missing linkset array');
    else {
      if (entry.anchor !== 'https://nfcdex.com/api/dinos.json') fail('api-catalog: unexpected anchor');
      for (const rel of ['service-desc', 'service-doc', 'status']) {
        if (!Array.isArray(entry[rel]) || !entry[rel][0]?.href) fail(`api-catalog: missing ${rel} link`);
      }
    }
  } catch (e) {
    fail(`api-catalog is not valid JSON: ${e}`);
  }
}

if (exists('.well-known/agent-skills/index.json')) {
  try {
    const index = JSON.parse(readDist('.well-known/agent-skills/index.json'));
    if (index.$schema !== 'https://schemas.agentskills.io/discovery/0.2.0/schema.json') fail('agent-skills: wrong $schema');
    const skill = index.skills?.[0];
    if (!skill) fail('agent-skills: no skills listed');
    else if (skill.url !== '/.well-known/agent-skills/nfcdex/SKILL.md') fail('agent-skills: unexpected skill url');
    else if (exists('.well-known/agent-skills/nfcdex/SKILL.md')) {
      const bytes = fs.readFileSync(path.join(dist, '.well-known/agent-skills/nfcdex/SKILL.md'));
      const digest = 'sha256:' + crypto.createHash('sha256').update(bytes).digest('hex');
      if (skill.digest !== digest) fail('agent-skills: digest does not match SKILL.md bytes');
      if (!bytes.toString('utf8').includes(skill.description)) fail('agent-skills: description does not match SKILL.md');
    }
  } catch (e) {
    fail(`agent-skills index is not valid JSON: ${e}`);
  }
}

if (exists('openapi.json')) {
  try {
    const api = JSON.parse(readDist('openapi.json'));
    if (!String(api.openapi || '').startsWith('3.1')) fail('openapi.json: expected OpenAPI 3.1');
    if (!api.paths?.['/api/dinos.json']?.get || !api.paths?.['/api/dinos/{slug}.json']?.get) fail('openapi.json: missing API paths');
    if (!api.components?.schemas?.DinoDetail) fail('openapi.json: missing DinoDetail schema');
  } catch (e) {
    fail(`openapi.json is not valid JSON: ${e}`);
  }
}

if (exists('auth.md') && !/^# auth\.md/.test(readDist('auth.md'))) fail('auth.md: missing H1 with auth.md');
if (exists('status.json')) {
  try {
    if (JSON.parse(readDist('status.json')).status !== 'ok') fail('status.json: status should be ok');
  } catch (e) {
    fail(`status.json is not valid JSON: ${e}`);
  }
}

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

if (!exists('cookies/index.html')) fail('missing dist/cookies/index.html');

// HTML sitemap should stay HTML-only
const sitemap = readDist('sitemap.xml');
const locs = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
if (locs.length !== 39) fail(`sitemap should have 39 HTML URLs, found ${locs.length}`);
if (locs.some((l) => /\.(md|txt)$/.test(l))) fail('sitemap should only list HTML pages');
if (locs.some((l) => !l.startsWith('https://nfcdex.com/'))) fail('sitemap has a non-production URL');

if (problems.length === 0) {
  console.log(`Agent readiness files OK: robots + headers, API catalog + OpenAPI, Agent Skill + digest, auth.md + status.json, 35 dino Markdown pages, index/section/credits Markdown, llms.txt, llms-full.txt, alternate links and ${locs.length}-URL HTML sitemap.`);
} else {
  console.error(`Agent readiness check failed (${problems.length}):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
