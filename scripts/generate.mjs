import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

const root = process.cwd();
const check = process.argv.includes('--check');
const outIdx = process.argv.indexOf('--out');
const outRoot =
  outIdx !== -1 && process.argv[outIdx + 1] ? path.resolve(process.argv[outIdx + 1]) : root;

const SAFE_ID = /^[a-z0-9-]+$/;
const SAFE_ASSET_NAME = /^[a-z0-9._-]+$/i;
const SAFE_TOKEN_KEY = /^--cc-[a-z0-9-]+$/;
const UNSAFE_CSS_VALUE = /[;{}<>]|<\/style|javascript:|expression\s*\(|@import/i;

const themesBase = path.resolve(root, 'theme-collection/themes');
const manifest = JSON.parse(
  await fs.readFile(path.join(root, 'theme-collection/manifest.json'), 'utf8'),
);

const css = [];
const registry = [];

for (const item of manifest) {
  if (typeof item.id !== 'string' || !SAFE_ID.test(item.id) || item.id.length > 32) {
    throw new Error(`Invalid theme id in manifest: ${String(item.id)}`);
  }
  const dir = path.resolve(themesBase, item.id);
  if (!dir.startsWith(themesBase + path.sep)) {
    throw new Error(`Theme directory escapes themes root: ${item.id}`);
  }
  const theme = JSON.parse(await fs.readFile(path.join(dir, 'theme.json'), 'utf8'));
  if (theme.id !== item.id) {
    throw new Error(`Theme id mismatch for ${item.id}`);
  }

  const outputs = {};
  for (const [kind, filename] of Object.entries(theme.assets)) {
    if (typeof filename !== 'string' || !SAFE_ASSET_NAME.test(filename) || filename.includes('..')) {
      throw new Error(`Invalid asset filename for ${item.id}.${kind}: ${String(filename)}`);
    }
    const srcPath = path.resolve(dir, filename);
    if (!srcPath.startsWith(dir + path.sep)) {
      throw new Error(`Asset path escapes theme directory: ${filename}`);
    }
    const bytes = await fs.readFile(srcPath);
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
    const ext = path.extname(filename);
    const generatedName = `${kind}.${hash}${ext}`;
    const outDir = path.join(outRoot, 'public/themes', item.id);
    await fs.mkdir(outDir, { recursive: true });
    await write(path.join(outDir, generatedName), bytes);
    outputs[kind] = `/themes/${item.id}/${generatedName}`;
  }

  try {
    const smBytes = await fs.readFile(path.join(dir, 'hero-sm.webp'));
    const smHash = createHash('sha256').update(smBytes).digest('hex').slice(0, 12);
    const smName = `hero-sm.${smHash}.webp`;
    const outDir = path.join(outRoot, 'public/themes', item.id);
    await fs.mkdir(outDir, { recursive: true });
    await write(path.join(outDir, smName), smBytes);
    outputs.heroSm = `/themes/${item.id}/${smName}`;
  } catch {
    // optional small thumbnail
  }

  for (const [k, v] of Object.entries(theme.tokens ?? {})) {
    if (!SAFE_TOKEN_KEY.test(k) || typeof v !== 'string' || UNSAFE_CSS_VALUE.test(v)) {
      throw new Error(`Unsafe CSS token in ${item.id}: ${k}`);
    }
  }

  const tokens = {
    ...theme.tokens,
    '--cc-hero-image': `url("${outputs.hero}")`,
    '--cc-chat-wallpaper': `url("${outputs.wallpaper}")`,
  };
  css.push(
    `[data-theme="${item.id}"] {\n${Object.entries(tokens)
      .map(([k, v]) => `  ${k}: ${v};`)
      .join('\n')}\n}`,
  );
  registry.push({ ...item, assets: outputs, effect: theme.effect });
}

await fs.mkdir(path.join(outRoot, 'src/themes/generated'), { recursive: true });
await write(path.join(outRoot, 'src/themes/generated/themes.css'), `${css.join('\n\n')}\n`);
await write(
  path.join(outRoot, 'src/themes/generated/manifest.json'),
  `${JSON.stringify(registry, null, 2)}\n`,
);

async function write(file, content) {
  if (check) {
    let prior;
    try {
      prior = await fs.readFile(file);
    } catch {
      // missing file
    }
    if (!prior || !prior.equals(Buffer.isBuffer(content) ? content : Buffer.from(content))) {
      throw new Error(`Generated file is stale: ${path.relative(root, file)}. Run npm run generate.`);
    }
  } else {
    await fs.writeFile(file, content);
  }
}

console.log(
  check
    ? 'Generated theme CSS, manifest, and hashed assets are current.'
    : 'Generated theme CSS, manifest copy, and hashed public assets.',
);

