import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));

export function validateData() {
  const problems = [];
  const fail = (msg) => problems.push(msg);

  const dinos = readJson('src/data/dinos.json');
  const sections = readJson('src/data/sections.json');
  const refs = readJson('src/data/references.json');
  const colors = readJson('src/data/colors.json');
  const eras = readJson('src/data/eras.json');
  const modelMap = readJson('src/data/model-map.json');

  if (!Array.isArray(dinos) || dinos.length !== 35) fail(`expected 35 dino entries, got ${dinos?.length}`);
  const raptors = (dinos || []).filter((d) => d.name.toLowerCase().includes('velociraptor'));
  if (raptors.length !== 1) fail(`expected exactly 1 Velociraptor entry, got ${raptors.length}`);
  if (!Array.isArray(eras) || eras.length < 5) fail('eras.json looks incomplete');

  const eraIds = new Set(eras.map((e) => e.id));
  const slugs = new Set();
  const numbers = new Set();
  const diets = new Set(['Meat-eater', 'Plant-eater', 'Omnivore']);
  const required = ['number', 'section', 'slug', 'name', 'scientificName', 'say', 'meaning', 'group', 'period', 'era', 'lived', 'diet', 'length', 'weight', 'where', 'alt', 'intro', 'sizeCompare'];

  dinos.forEach((d, i) => {
    const where = d && d.slug ? d.slug : `entry #${i + 1}`;
    for (const key of required) {
      if (d[key] === undefined || d[key] === null || String(d[key]).trim() === '') fail(`${where}: missing ${key}`);
    }
    if (typeof d.isDinosaur !== 'boolean') fail(`${where}: isDinosaur must be boolean`);
    if (!slugs.has(d.slug)) slugs.add(d.slug);
    if (numbers.has(d.number)) fail(`${where}: duplicate number ${d.number}`);
    numbers.add(d.number);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(d.slug)) fail(`${where}: slug must be lowercase kebab-case`);
    if (!sections[d.section]) fail(`${where}: unknown section ${d.section}`);
    if (!eraIds.has(d.era)) fail(`${where}: unknown era ${d.era}`);
    if (!diets.has(d.diet)) fail(`${where}: unknown diet ${d.diet}`);
    if (!Array.isArray(d.wowFacts) || d.wowFacts.length < 3) fail(`${where}: needs at least 3 wow facts`);
    for (const f of d.wowFacts || []) {
      if (!f.emoji || !f.title || !f.text) fail(`${where}: wow fact missing fields`);
    }
    if (!Array.isArray(d.sources) || d.sources.length < 1) fail(`${where}: needs at least 1 source`);
    for (const s of d.sources || []) {
      if (!/^https:\/\//.test(s.url)) fail(`${where}: source URL must be https (${s.url})`);
      if (!s.label) fail(`${where}: source missing label`);
    }
    if (!refs[d.slug]) fail(`${where}: missing reference image credit`);
    else {
      for (const key of ['title', 'author', 'license', 'sourceUrl', 'caption']) {
        if (!refs[d.slug][key]) fail(`${where}: reference credit missing ${key}`);
      }
      if (!/^https:\/\//.test(refs[d.slug].sourceUrl)) fail(`${where}: reference sourceUrl must be https`);
    }
    if (!colors[d.slug]) fail(`${where}: missing colour entry`);
    if (!fs.existsSync(path.join(root, 'src/assets/models', `${d.slug}.png`))) fail(`${where}: missing model render`);
    if (!fs.existsSync(path.join(root, 'src/assets/refs', `${d.slug}.webp`))) fail(`${where}: missing reference image`);
    if (d.extraModel) {
      for (const key of ['image', 'label', 'alt']) if (!d.extraModel[key]) fail(`${where}: extraModel missing ${key}`);
      if (d.extraModel && !fs.existsSync(path.join(root, 'src/assets/models', `${d.extraModel.image}.png`))) fail(`${where}: missing extra model render`);
    }
  });

  for (let n = 1; n <= 35; n++) if (!numbers.has(n)) fail(`missing entry number ${n}`);

  if (modelMap.length !== dinos.length) fail(`model-map has ${modelMap.length} entries, expected ${dinos.length}`);

  // model-map.json (source manifest copy) must line up with data
  for (const m of modelMap) {
    const d = dinos.find((x) => x.number === m.number);
    if (!d) fail(`model-map #${m.number}: no matching dino`);
    else if (d.slug !== m.slug) fail(`model-map #${m.number}: slug mismatch ${m.slug} vs ${d.slug}`);
  }

  // known non-dinosaurs must be labelled honestly
  for (const slug of ['pteranodon', 'plesiosaurus', 'mosasaurus', 'ichthyosaurus', 'dimetrodon', 'quetzalcoatlus', 'protostega', 'deinosuchus', 'dunkleosteus', 'titanoboa']) {
    const d = dinos.find((x) => x.slug === slug);
    if (d && d.isDinosaur !== false) fail(`${slug}: should be marked isDinosaur: false`);
  }

  return { ok: problems.length === 0, problems, counts: { dinos: dinos.length, sections: Object.keys(sections).length, refs: Object.keys(refs).length } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const res = validateData();
  if (res.ok) console.log(`Data OK: ${res.counts.dinos} dinos, ${res.counts.sections} section(s), ${res.counts.refs} reference credits.`);
  else {
    console.error(`Data validation failed (${res.problems.length}):\n- ${res.problems.join('\n- ')}`);
    process.exit(1);
  }
}
