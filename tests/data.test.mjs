import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validateData } from '../scripts/validate-data.mjs';

const readText = (rel) => fs.readFileSync(rel, 'utf8');

test('dataset validates (35 entries, credits, images, sources)', () => {
  const res = validateData();
  assert.deepEqual(res.problems, []);
  assert.equal(res.counts.dinos, 35);
});

test('every entry has a unique slug and number 1..35', () => {
  const dinos = JSON.parse(readText('src/data/dinos.json'));
  assert.equal(new Set(dinos.map((d) => d.slug)).size, 35);
  assert.deepEqual(dinos.map((d) => d.number).sort((a, b) => a - b), Array.from({ length: 35 }, (_, i) => i + 1));
});

test('Velociraptor appears exactly once and both models share its page', () => {
  const dinos = JSON.parse(readText('src/data/dinos.json'));
  const raptors = dinos.filter((d) => d.name.toLowerCase().includes('velociraptor'));
  assert.equal(raptors.length, 1);
  assert.equal(raptors[0].slug, 'velociraptor');
  assert.deepEqual(raptors[0].extraModel, {
    image: 'velociraptor-classic',
    label: 'Classic Velociraptor model',
    alt: 'Chibi terracotta-orange Velociraptor model with a long tail and a round base',
  });
});

test('content and credits contain no em dashes', () => {
  for (const rel of ['src/data/dinos.json', 'src/data/sections.json', 'src/data/references.json']) {
    assert.ok(!readText(rel).includes('\u2014'), `${rel} still contains an em dash`);
  }
});

test('reference images use only open licences (no NC/ND / fair use)', () => {
  const refs = JSON.parse(readText('src/data/references.json'));
  assert.equal(Object.keys(refs).length, 35);
  for (const [slug, r] of Object.entries(refs)) {
    assert.ok(/^(CC0|CC BY|Public domain)/i.test(r.license), `${slug} has unexpected licence: ${r.license}`);
    assert.ok(!/NC|ND/i.test(r.license), `${slug} has a non-open licence: ${r.license}`);
    assert.ok(r.sourceUrl.startsWith('https://commons.wikimedia.org/'), `${slug} source should point to Wikimedia Commons`);
  }
});
