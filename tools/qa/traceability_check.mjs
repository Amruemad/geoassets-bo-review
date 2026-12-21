// Zero-dependency traceability check for GeoAssets Release 2.0.0 (TASK-034-T11).
// Reads:
//   - docs/01-business-analysis/user-stories.md (approved story IDs)
//   - docs/05-testing/test-cases.md (non-retired test cases mapped to each story)
//   - app/server/test and app/web/test (automated test files referencing US-###)
// Exits with code 1 if any approved story has zero non-retired test cases.

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const storiesPath = path.join(root, 'docs/01-business-analysis/user-stories.md');
const testCasesPath = path.join(root, 'docs/05-testing/test-cases.md');

// Explicit fallback mapping for stories verified by automated tests without a literal US-### comment.
const FALLBACK_TEST_FILES = {
  'US-017': ['app/web/test/asset-form.test.tsx (manual physical-phone check PENDING)'],
  'US-025': ['app/web/test/map-page.test.tsx', 'app/web/test/release-121-defects.test.ts'],
  'US-046': ['app/web/test/i18n.test.ts', 'app/web/test/account.test.tsx', 'app/server/test/auth.test.ts'],
  'US-048': ['app/web/test/format.test.ts', 'app/web/test/assetDates.test.ts', 'app/server/test/assets-list.test.ts'],
};

const storiesText = readFileSync(storiesPath, 'utf8');
const stories = [...storiesText.matchAll(/^### (US-\d+)\s*·\s*(.+)$/gm)].map((m) => ({
  id: m[1],
  title: m[2].trim(),
}));

const tcLines = readFileSync(testCasesPath, 'utf8').split(/\r?\n/);
const activeCasesByStory = new Map(stories.map((s) => [s.id, 0]));
let curStory = null;

for (const line of tcLines) {
  const secMatch = line.match(/^### (US-\d+)/);
  if (secMatch) {
    curStory = secMatch[1];
    continue;
  }
  if (line.startsWith('## ') || line.startsWith('### ')) {
    curStory = null;
    continue;
  }
  if (!/^\| TC-\d+ \|/.test(line)) continue;
  if (/\|\s*RETIRED\b/.test(line)) continue;

  const cols = line.split('|').map((c) => c.trim());
  // New V2.0.0 table has Story in column 2 (| TC-519 | US-011 | ... | NEW |)
  let storyId = curStory;
  if (!storyId && cols[2] && /^US-\d+$/.test(cols[2])) {
    storyId = cols[2];
  }
  if (storyId && activeCasesByStory.has(storyId)) {
    activeCasesByStory.set(storyId, activeCasesByStory.get(storyId) + 1);
  }
}

// Scan automated test files under app/server/test and app/web/test for literal US-### tags
const testDirs = [
  path.join(root, 'app/server/test'),
  path.join(root, 'app/web/test'),
];
const testFiles = [];
for (const dir of testDirs) {
  for (const name of readdirSync(dir)) {
    if (/\.(ts|tsx)$/.test(name)) {
      const full = path.join(dir, name);
      const rel = path.relative(root, full).replace(/\\/g, '/');
      testFiles.push({ rel, text: readFileSync(full, 'utf8') });
    }
  }
}

let missingActive = 0;
const noLiteralTag = [];
const lines = [];
lines.push('GeoAssets 2.0.0 Traceability Check');
lines.push('Story   | Active TCs | Auto Files (literal) | Note / Title');
lines.push('--------|------------|----------------------|------------------------------------------');

for (const s of stories) {
  const tcCount = activeCasesByStory.get(s.id) ?? 0;
  const re = new RegExp(`\\b${s.id}\\b`);
  const literalFiles = testFiles.filter((f) => re.test(f.text)).map((f) => f.rel);
  if (tcCount === 0) missingActive++;
  let note = s.title;
  if (literalFiles.length === 0) {
    noLiteralTag.push(s.id);
    const fb = FALLBACK_TEST_FILES[s.id]?.join(', ') ?? 'NONE';
    note = `${s.title} [no literal tag; mapped: ${fb}]`;
  }
  lines.push(
    `${s.id.padEnd(7)} | ${String(tcCount).padStart(10)} | ${String(literalFiles.length).padStart(20)} | ${note}`,
  );
}

lines.push('');
lines.push(`Total approved stories: ${stories.length}`);
lines.push(`Stories with 0 active TCs: ${missingActive}`);
lines.push(`Stories without literal US-### tag in automated tests: ${noLiteralTag.length > 0 ? noLiteralTag.join(', ') : 'none'}`);

console.log(lines.join('\n'));
if (missingActive > 0) process.exit(1);
