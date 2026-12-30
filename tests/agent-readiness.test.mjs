import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (rel) => fs.readFileSync(rel, 'utf8');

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
