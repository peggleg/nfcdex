import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';

const read = (rel) => fs.readFileSync(rel, 'utf8');
const readJson = (rel) => JSON.parse(read(rel));
const sha256 = (rel) => 'sha256:' + crypto.createHash('sha256').update(fs.readFileSync(rel)).digest('hex');

test('robots.txt declares the Content Signals policy and AI crawler groups', () => {
  const robots = read('public/robots.txt');
  assert.match(robots, /^User-agent: \*$/m);
  assert.match(robots, /^Content-Signal: search=yes, ai-input=yes, ai-train=no$/m);
  assert.match(robots, /^Allow: \/$/m);
  assert.match(robots, /^User-agent: OAI-SearchBot$/m);
  assert.match(robots, /^User-agent: GPTBot$/m);
  assert.match(robots, /^Disallow: \/$/m);
  assert.match(robots, /^Sitemap: https:\/\/nfcdex\.com\/sitemap\.xml$/m);
  assert.ok(!robots.includes('ai-train=yes'), 'policy should keep ai-train off');
});

test('response headers repeat the Content Signal and type the Markdown endpoints', () => {
  const headers = read('public/_headers');
  assert.match(headers, /^\s+Content-Signal: search=yes, ai-input=yes, ai-train=no$/m);
  assert.match(headers, /^\/\*\.md$/m);
  assert.match(headers, /Content-Type: text\/markdown; charset=utf-8/);
});

test('homepage Link headers point agents at the catalog, API description, llms.txt and Markdown', () => {
  const headers = read('public/_headers');
  const block = headers.split(/\r?\n\r?\n/).find((b) => b.trim().split(/\r?\n/)[0] === '/');
  assert.ok(block, 'missing "/" header rule');
  const link = block.split(/\r?\n/).find((line) => line.trim().startsWith('Link:'));
  assert.ok(link, 'homepage rule has no Link header');
  for (const rel of ['api-catalog', 'service-desc', 'describedby', 'alternate']) {
    assert.match(link, new RegExp(`rel="${rel}"`), `missing rel="${rel}"`);
  }
  assert.match(link, /\.well-known\/api-catalog/);
  assert.match(link, /openapi\.json/);
  assert.match(link, /llms\.txt/);
  assert.match(link, /index\.md/);
  assert.match(headers, /^\/\.well-known\/api-catalog$/m);
  assert.match(headers, /Content-Type: application\/linkset\+json/);
});

test('API catalog is a valid linkset for the public JSON API', () => {
  const catalog = readJson('public/.well-known/api-catalog');
  assert.ok(Array.isArray(catalog.linkset) && catalog.linkset.length >= 1);
  const entry = catalog.linkset[0];
  assert.equal(entry.anchor, 'https://nfcdex.com/api/dinos.json');
  for (const rel of ['service-desc', 'service-doc', 'status']) {
    assert.ok(Array.isArray(entry[rel]) && entry[rel][0].href.startsWith('https://nfcdex.com/'), `missing ${rel}`);
  }
  assert.equal(entry['service-desc'][0].href, 'https://nfcdex.com/openapi.json');
  assert.ok(fs.existsSync('public/status.json'));
  assert.equal(readJson('public/status.json').status, 'ok');
});

test('Agent Skills index points at SKILL.md and its digest matches the file bytes', () => {
  const index = readJson('public/.well-known/agent-skills/index.json');
  assert.equal(index.$schema, 'https://schemas.agentskills.io/discovery/0.2.0/schema.json');
  assert.equal(index.skills.length, 1);
  const skill = index.skills[0];
  assert.equal(skill.name, 'nfcdex-dinosaurs');
  assert.equal(skill.type, 'skill-md');
  assert.equal(skill.url, '/.well-known/agent-skills/nfcdex/SKILL.md');
  const skillPath = 'public' + skill.url;
  assert.equal(skill.digest, sha256(skillPath));
  const body = read(skillPath);
  assert.match(body, /^---\nname: nfcdex-dinosaurs\ndescription: .+\n---\n/);
  assert.ok(body.includes(skill.description), 'index description should match SKILL.md frontmatter');
  assert.ok(body.includes('/api/dinos.json'));
});

test('auth.md explains that no authentication is needed', () => {
  const auth = read('public/auth.md');
  assert.match(auth, /^# auth\.md/);
  assert.match(auth, /no authentication/i);
  assert.ok(auth.includes('/api/dinos.json'));
});

test('WebMCP tools are registered with feature detection and read-only annotations', () => {
  const script = read('src/scripts/agent-tools.ts');
  assert.ok(script.includes('toolManager'));
  assert.ok(script.includes('.modelContext'));
  assert.ok(script.includes('registerTool'));
  assert.ok(script.includes("name: 'search_dinosaurs'"));
  assert.ok(script.includes("name: 'get_dinosaur'"));
  assert.ok(script.includes("effectHint: 'none'"));
});
