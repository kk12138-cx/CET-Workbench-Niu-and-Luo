/**
 * Glisse skips backdrop refraction for glass larger than 80,000 CSS px²
 * (about 283 × 283 px). Big panels in this workbench are much larger, so
 * without lifting that cap they would only frost, never bend.
 *
 * The cap lives in the published dist as `const VAST = 8e4;`. npm runs this
 * script after every install (see package.json "postinstall"); the patch is
 * idempotent and leaves the library untouched if a future version no longer
 * has that exact constant.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = [
  'node_modules/glisse/dist/index.js',
  'node_modules/glisse/dist/index.cjs',
];
const FROM = 'const VAST = 8e4;';
const TO = 'const VAST = 1e9;';

let found = 0;
let patched = 0;
for (const rel of files) {
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) continue;
  found += 1;
  const source = fs.readFileSync(file, 'utf8');
  if (source.includes(TO)) continue;
  if (!source.includes(FROM)) continue;
  fs.writeFileSync(file, source.replaceAll(FROM, TO));
  patched += 1;
}

if (!found) {
  console.warn('[patch-glisse] glisse dist not found; run npm install first.');
} else if (patched) {
  console.log(`[patch-glisse] lifted the refraction area cap (${patched} bundle${patched > 1 ? 's' : ''}).`);
} else {
  console.log('[patch-glisse] bundles already patched or constant not found.');
}
