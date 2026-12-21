// Zero-dependency test-case counter for docs/05-testing/test-cases.md (TASK-034).
// Reads every `| TC-NNN | ... |` row, classifies by its final V2 Status cell, and compares
// the measured counts against the summary table at the top of the file. Exits 1 on mismatch.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const tcPath = path.join(root, 'docs/05-testing/test-cases.md');
const text = readFileSync(tcPath, 'utf8');
const lines = text.split(/\r?\n/);

const counts = {
  RETIRED: 0,
  'REVIEWED/CHANGED': 0,
  KEPT: 0,
  NEW: 0,
  UNKNOWN: 0,
};

const unknownRows = [];
for (const line of lines) {
  if (!/^\| TC-\d+ \|/.test(line)) continue;
  const cols = line.split('|').map((c) => c.trim()).filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);
  const statusCell = cols[cols.length - 1] ?? '';
  if (/^RETIRED\b/.test(statusCell)) counts.RETIRED++;
  else if (/^REVIEWED\/CHANGED\b/.test(statusCell)) counts['REVIEWED/CHANGED']++;
  else if (/^KEPT\b/.test(statusCell)) counts.KEPT++;
  else if (/^NEW\b/.test(statusCell)) counts.NEW++;
  else {
    counts.UNKNOWN++;
    unknownRows.push(`${cols[0]}: ${statusCell}`);
  }
}

const active = counts.KEPT + counts['REVIEWED/CHANGED'] + counts.NEW;
const total = counts.RETIRED + active + counts.UNKNOWN;

console.log('Measured counts from docs/05-testing/test-cases.md:');
console.log(`  RETIRED:          ${counts.RETIRED}`);
console.log(`  REVIEWED/CHANGED: ${counts['REVIEWED/CHANGED']}`);
console.log(`  KEPT:             ${counts.KEPT}`);
console.log(`  NEW:              ${counts.NEW}`);
console.log(`  UNKNOWN:          ${counts.UNKNOWN}`);
console.log(`  Total active:     ${active}`);
console.log(`  Grand total:      ${total}`);

if (unknownRows.length > 0) {
  console.log('Unknown status rows:', unknownRows);
}

// Compare with the summary table at the top of test-cases.md
const tablePatterns = [
  ['RETIRED', /\|\s*\*\*RETIRED\*\*\s*\|\s*(\d+)\s*\|/],
  ['REVIEWED/CHANGED', /\|\s*\*\*REVIEWED\/CHANGED\*\*\s*\|\s*(\d+)\s*\|/],
  ['KEPT', /\|\s*\*\*KEPT\*\*\s*\|\s*(\d+)\s*\|/],
  ['NEW', /\|\s*\*\*NEW[^|]*\*\*\s*\|\s*(\d+)\s*\|/],
  ['active', /\|\s*\*\*Total active[^|]*\*\*\s*\|\s*\*\*(\d+)\*\*\s*\|/],
  ['total', /\|\s*Grand total[^|]*\|\s*(\d+)\s*\|/],
];

const expected = {
  RETIRED: counts.RETIRED,
  'REVIEWED/CHANGED': counts['REVIEWED/CHANGED'],
  KEPT: counts.KEPT,
  NEW: counts.NEW,
  active,
  total,
};

let mismatches = 0;
for (const [label, re] of tablePatterns) {
  const m = text.match(re);
  const stated = m ? Number(m[1]) : null;
  if (stated !== expected[label]) {
    console.error(`MISMATCH for ${label}: table says ${stated}, measured ${expected[label]}`);
    mismatches++;
  }
}

if (mismatches > 0 || counts.UNKNOWN > 0) process.exit(1);
console.log('OK: summary table matches measured row counts.');
