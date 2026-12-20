import fs from 'node:fs/promises';
import path from 'node:path';

const THEMES_DIR = path.join(process.cwd(), 'src/themes');
const SCAN_EXT = /\.(?:ts|tsx|js|jsx|mjs|cjs|css|json)$/;

const LAB_IMPORT_PATTERNS = [
  // ES import/export ... from '@/lab...' or '../lab...'
  /\bfrom\s+['"](?:@\/lab(?:\/|$)|(?:\.\.\/)+lab(?:\/|$)|src\/lab(?:\/|$))/,
  // ES side-effect import '@/lab...' or '../lab...'
  /\bimport\s+['"](?:@\/lab(?:\/|$)|(?:\.\.\/)+lab(?:\/|$)|src\/lab(?:\/|$))/,
  // Dynamic import(...) or CommonJS require(...)
  /\b(?:import|require)\s*\(\s*['"`](?:@\/lab(?:\/|$)|(?:\.\.\/)+lab(?:\/|$)|src\/lab(?:\/|$))/,
  // CSS @import or url(...) referencing lab or lab-temp
  /@import\s+(?:url\s*\(\s*)?['"]?(?:@\/lab(?:\/|$)|(?:\.\.\/)+lab(?:\/|$)|\/lab-temp\/)/i,
  // Direct reference to temporary lab assets
  /['"`]\/lab-temp\//,
];

async function walk(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) files.push(...(await walk(full)));
    else if (SCAN_EXT.test(e.name)) files.push(full);
  }
  return files;
}

const files = await walk(THEMES_DIR);
const violations = [];
for (const file of files) {
  const content = await fs.readFile(file, 'utf8');
  if (LAB_IMPORT_PATTERNS.some((re) => re.test(content))) {
    violations.push(path.relative(process.cwd(), file));
  }
}

if (violations.length) {
  console.error('Pack files must not import from src/lab or /lab-temp:', violations.join(', '));
  process.exit(1);
}
console.log(`Checked ${files.length} pack files: 0 lab imports.`);

