// scripts/generate-hex-stubs.mjs
// Usage: node scripts/generate-hex-stubs.mjs > data/hexes.json
// Reads grid dimensions from data/map-config.json and emits a full hex list.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const cfg = JSON.parse(readFileSync(join(root, 'data/map-config.json'), 'utf8'));
const existing = JSON.parse(readFileSync(join(root, 'data/hexes.json'), 'utf8'));
const byId = new Map(existing.map((h) => [h.id, h]));

function rowLetters(row) {
  let n = row;
  let s = '';
  while (true) {
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
    if (n < 0) break;
  }
  return s;
}

const out = [];
for (let row = 0; row < cfg.grid.rows; row++) {
  for (let col = 0; col < cfg.grid.cols; col++) {
    const id = `${rowLetters(row)}-${col}`;
    if (byId.has(id)) {
      out.push(byId.get(id));
    } else {
      out.push({ id, coord: { row, col }, terrain: 'plains', status: 'none' });
    }
  }
}

process.stdout.write(JSON.stringify(out, null, 2) + '\n');
