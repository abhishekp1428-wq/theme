import fs from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const errors = [];

const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', '.vite']);
const CODE_EXTS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.html']);
const TEXT_EXTS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.html', '.css', '.json']);

// Patterns forbidden in runtime code and HTML
const DANGEROUS_CODE_PATTERNS = [
  { name: 'dangerouslySetInnerHTML', re: /\bdangerouslySetInnerHTML\b/ },
  { name: 'innerHTML assignment', re: /\.innerHTML\b/ },
  { name: 'outerHTML assignment', re: /\.outerHTML\b/ },
  { name: 'document.write', re: /\bdocument\.write\s*\(/ },
  { name: 'eval()', re: /\beval\s*\(/ },
  { name: 'new Function()', re: /\bnew\s+Function\s*\(/ },
];

// External URLs forbidden in runtime src/ and index.html (excluding XML namespaces)
const EXTERNAL_URL_RE = /https?:\/\/[^\s"'`)<>]+/gi;
const ALLOWED_NON_NETWORK_URLS = new Set([
  'http://www.w3.org/2000/svg',
  'http://www.w3.org/1999/xlink',
  'https://json-schema.org/draft/2020-12/schema',
]);

// Unsafe SVG patterns
const UNSAFE_SVG_PATTERNS = [
  { name: '<script> tag', re: /<script\b/i },
  { name: 'inline event handler (on*=)', re: /\bon[a-z]+\s*=/i },
  { name: 'javascript: URI', re: /javascript\s*:/i },
  { name: '<foreignObject> tag', re: /<foreignobject\b/i },
  {
    name: 'external href/xlink:href',
    re: /\b(?:xlink:)?href\s*=\s*["']\s*(?:https?:|\/\/|data:text\/html)/i,
  },
];

// Secret-like patterns across the repository
const SECRET_PATTERNS = [
  { name: 'private key header', re: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/ },
  { name: 'Google API key', re: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { name: 'OpenAI/Stripe secret key', re: /\bsk-(?:live-|test-|proj-)?[0-9A-Za-z_-]{20,}\b/ },
  { name: 'GitHub token', re: /\bgh[pousr]_[0-9A-Za-z]{20,}\b/ },
  { name: 'AWS access key id', re: /\bAKIA[0-9A-Z]{16}\b/ },
  {
    name: 'hardcoded secret/token assignment',
    re: /\b(?:API_KEY|SECRET_KEY|ACCESS_TOKEN|AUTH_TOKEN|PRIVATE_KEY)\s*[:=]\s*["'][A-Za-z0-9_\-.+/=]{12,}["']/,
  },
];

async function walk(dir, out = []) {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walk(full, out);
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

function rel(filePath) {
  return path.relative(root, filePath).replace(/\\/g, '/');
}

// 1. Disallow committed .env files (except .env.example)
const rootEntries = await fs.readdir(root, { withFileTypes: true });
for (const entry of rootEntries) {
  if (entry.isFile() && /^\.env(?:\..+)?$/.test(entry.name) && entry.name !== '.env.example') {
    errors.push(`Forbidden environment file present: ${entry.name}`);
  }
}

// 2. Scan index.html, public/ runtime scripts, and src/ for dangerous sinks, inline scripts, & external URLs
const runtimeFiles = [
  path.join(root, 'index.html'),
  ...(await walk(path.join(root, 'public'))),
  ...(await walk(path.join(root, 'src'))),
];
for (const file of runtimeFiles) {
  const ext = path.extname(file).toLowerCase();
  if (!CODE_EXTS.has(ext) && ext !== '.css') continue;
  const relPath = rel(file);
  const isTest = /\.(?:test|spec)\.[cm]?[jt]sx?$/.test(relPath);
  const content = await fs.readFile(file, 'utf8');

  if (ext === '.html') {
    for (const match of content.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      const attrs = match[1] ?? '';
      const body = (match[2] ?? '').trim();
      if (!/\bsrc\s*=\s*["'][^"']+["']/i.test(attrs) || body.length > 0) {
        errors.push(`${relPath}: inline <script> forbidden under script-src 'self' CSP`);
      }
    }
    if (/\bon[a-z]+\s*=/i.test(content)) {
      errors.push(`${relPath}: inline event handler forbidden under script-src 'self' CSP`);
    }
  }

  if (!isTest && CODE_EXTS.has(ext)) {
    for (const { name, re } of DANGEROUS_CODE_PATTERNS) {
      if (re.test(content)) {
        errors.push(`${relPath}: forbidden pattern (${name})`);
      }
    }
  }

  if (!isTest) {
    for (const match of content.matchAll(EXTERNAL_URL_RE)) {
      const url = match[0].replace(/[.,;)]+$/, '');
      if (!ALLOWED_NON_NETWORK_URLS.has(url)) {
        errors.push(`${relPath}: unexpected external URL (${url})`);
      }
    }
  }
}

// 3. Scan scripts/ (excluding check-security.mjs itself) for dangerous sinks
const scriptFiles = await walk(path.join(root, 'scripts'));
for (const file of scriptFiles) {
  const relPath = rel(file);
  if (relPath === 'scripts/check-security.mjs') continue;
  if (!CODE_EXTS.has(path.extname(file).toLowerCase())) continue;
  const content = await fs.readFile(file, 'utf8');
  for (const { name, re } of DANGEROUS_CODE_PATTERNS) {
    if (re.test(content)) {
      errors.push(`${relPath}: forbidden pattern (${name})`);
    }
  }
}

// 4. Scan all SVGs in theme-collection/ and public/
const svgRoots = [path.join(root, 'theme-collection'), path.join(root, 'public')];
let svgCount = 0;
for (const dir of svgRoots) {
  const files = await walk(dir);
  for (const file of files) {
    if (path.extname(file).toLowerCase() !== '.svg') continue;
    svgCount++;
    const content = await fs.readFile(file, 'utf8');
    for (const { name, re } of UNSAFE_SVG_PATTERNS) {
      if (re.test(content)) {
        errors.push(`${rel(file)}: unsafe SVG (${name})`);
      }
    }
  }
}

// 5. Scan project text files for secret-like patterns
const secretScanFiles = [
  path.join(root, 'index.html'),
  ...(await walk(path.join(root, 'public'))),
  ...(await walk(path.join(root, 'src'))),
  ...(await walk(path.join(root, 'scripts'))),
  ...(await walk(path.join(root, 'theme-collection'))),
];
for (const file of secretScanFiles) {
  const relPath = rel(file);
  if (relPath === 'scripts/check-security.mjs') continue;
  const isTest = /\.(?:test|spec)\.[cm]?[jt]sx?$/.test(relPath);
  if (isTest) continue;
  if (!TEXT_EXTS.has(path.extname(file).toLowerCase())) continue;
  const content = await fs.readFile(file, 'utf8');
  for (const { name, re } of SECRET_PATTERNS) {
    if (re.test(content)) {
      errors.push(`${relPath}: possible secret detected (${name})`);
    }
  }
}

if (errors.length > 0) {
  console.error(errors.map((e) => `✗ ${e}`).join('\n'));
  process.exit(1);
}

console.log(
  `Security check passed (${runtimeFiles.length} runtime files, ${svgCount} SVGs, 0 unsafe sinks/URLs/SVGs/secrets).`,
);
