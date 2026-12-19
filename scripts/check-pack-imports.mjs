import fs from 'node:fs/promises';
import path from 'node:path';

const THEMES_DIR = path.join(process.cwd(), 'src/themes');

async function walk(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) files.push(...(await walk(full)));
    else if (/\.(ts|tsx|js|jsx|css)$/.test(e.name)) files.push(full);
  }
  return files;
}

const files = await walk(THEMES_DIR);
const violations = [];
for (const file of files) {
  const content = await fs.readFile(file, 'utf8');
  if (/from\s+['"](?:@\/lab|\.\.?\/.*lab)/.test(content)) {
    violations.push(path.relative(process.cwd(), file));
  }
}

if (violations.length) {
  console.error('Pack files must not import from src/lab:', violations.join(', '));
  process.exit(1);
}
console.log(`Checked ${files.length} pack files: 0 lab imports.`);
