import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validateData } from '../scripts/validate-data.mjs';

test('dataset validates (36 entries, credits, images, sources)', () => {
  const res = validateData();
  assert.deepEqual(res.problems, []);
  assert.equal(res.counts.dinos, 36);
});

test('every entry has a unique slug and number 1..36', () => {
  const dinos = JSON.parse(fs.readFileSync('src/data/dinos.json', 'utf8'));
  assert.equal(new Set(dinos.map((d) => d.slug)).size, 36);
  assert.deepEqual(dinos.map((d) => d.number).sort((a, b) => a - b), Array.from({ length: 36 }, (_, i) => i + 1));
});

test('reference images use only open licences (no NC/ND / fair use)', () => {
  const refs = JSON.parse(fs.readFileSync('src/data/references.json', 'utf8'));
  for (const [slug, r] of Object.entries(refs)) {
    assert.ok(/^(CC0|CC BY|Public domain)/i.test(r.license), `${slug} has unexpected licence: ${r.license}`);
    assert.ok(!/NC|ND/i.test(r.license), `${slug} has a non-open licence: ${r.license}`);
    assert.ok(r.sourceUrl.startsWith('https://commons.wikimedia.org/'), `${slug} source should point to Wikimedia Commons`);
  }
});
