#!/usr/bin/env node
// Extract the 8 model features for every row of tools/dataset.jsonl (and probe.jsonl),
// using the exact same JS code the browser runs. Writes tools/features.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractFeatures } from '../public/src/features.js';

const here = path.dirname(fileURLToPath(import.meta.url));

function readJsonl(file) {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => JSON.parse(l));
}

const dataset = readJsonl(path.join(here, 'dataset.jsonl'));
const probe = readJsonl(path.join(here, 'probe.jsonl'));

function rows(list) {
  return list.map((r) => {
    const f = extractFeatures(r.text, r.lang);
    return { ...r, values: f.values, counts: f.counts, tokens: f.tokens };
  });
}

const out = {
  generatedBy: 'tools/extract_features.mjs',
  featureIds: ['length', 'longWord', 'jargon', 'passive', 'nominal', 'clause', 'negation', 'number'],
  train: rows(dataset),
  probe: rows(probe),
};
fs.writeFileSync(path.join(here, 'features.json'), JSON.stringify(out));
console.log(`features: ${out.train.length} train rows, ${out.probe.length} probe rows`);
