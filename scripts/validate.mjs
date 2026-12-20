import Ajv2020 from 'ajv/dist/2020.js';
import fs from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const manifest = JSON.parse(
  await fs.readFile(path.join(root, 'theme-collection/manifest.json'), 'utf8'),
);
const schema = JSON.parse(
  await fs.readFile(path.join(root, 'theme-collection/theme.schema.json'), 'utf8'),
);
const validateSchema = new Ajv2020({ allErrors: true }).compile(schema);

const required = [
  '--cc-bg',
  '--cc-surface',
  '--cc-surface-2',
  '--cc-text',
  '--cc-text-muted',
  '--cc-accent',
  '--cc-accent-gradient',
  '--cc-cta-bg',
  '--cc-cta-text',
  '--cc-border',
  '--cc-glow',
  '--cc-nav-active',
  '--cc-hero-image',
  '--cc-chat-wallpaper',
  '--cc-on-hero',
  '--cc-on-hero-muted',
  '--cc-wordmark',
  '--cc-wordmark-accent',
  '--cc-crown-bg',
  '--cc-crown-ring',
  '--cc-heart-bg',
  '--cc-heart-fg',
  '--cc-heart-ring',
  '--cc-card-border',
  '--cc-glass-bg',
  '--cc-nav-bar-bg',
  '--cc-photo-ring',
];

const SAFE_ASSET_NAME = /^[a-z0-9._-]+$/i;
const SAFE_TOKEN_KEY = /^--cc-[a-z0-9-]+$/;
const UNSAFE_CSS_VALUE = /[;{}<>]|<\/style|javascript:|expression\s*\(|@import|url\s*\(\s*["']?(?:https?:|\/\/|javascript:|data:text\/html)/i;
const SVG_FORBIDDEN_PATTERNS = [
  { name: '<script> tag', re: /<script\b/i },
  { name: 'inline event handler (on*=)', re: /\bon[a-z]+\s*=/i },
  { name: 'javascript: URI', re: /javascript\s*:/i },
  { name: '<foreignObject> tag', re: /<foreignobject\b/i },
  { name: 'external href/xlink:href', re: /\b(?:xlink:)?href\s*=\s*["']\s*(?:https?:|\/\/|data:text\/html)/i },
];

async function validateSvgFile(filePath, label, errors) {
  const content = await fs.readFile(filePath, 'utf8');
  for (const { name, re } of SVG_FORBIDDEN_PATTERNS) {
    if (re.test(content)) {
      errors.push(`${label}: unsafe SVG content (${name})`);
    }
  }
}

const errors = [];
const ids = new Set();

for (const entry of manifest) {
  if (!/^[a-z0-9-]+$/.test(entry.id) || entry.id.length > 32) {
    errors.push(`manifest invalid id: ${entry.id}`);
  }
  if (ids.has(entry.id)) errors.push(`duplicate manifest id: ${entry.id}`);
  ids.add(entry.id);
  if (!['free', 'premium'].includes(entry.tier)) {
    errors.push(`${entry.id}: invalid tier ${entry.tier}`);
  }
  if (!Array.isArray(entry.palette) || entry.palette.length !== 4) {
    errors.push(`${entry.id}: palette must contain four swatches`);
  }

  const themesBase = path.resolve(root, 'theme-collection/themes');
  const dir = path.resolve(themesBase, entry.id);
  if (!dir.startsWith(themesBase + path.sep)) {
    errors.push(`${entry.id}: theme directory escapes themes root`);
    continue;
  }

  try {
    const theme = JSON.parse(await fs.readFile(path.join(dir, 'theme.json'), 'utf8'));
    if (!validateSchema(theme)) {
      errors.push(`${entry.id}: schema: ${JSON.stringify(validateSchema.errors)}`);
    }
    if (theme.id !== entry.id) {
      errors.push(`${entry.id}: folder/manifest/theme id mismatch`);
    }

    const tokens = theme.tokens ?? {};
    for (const token of required) {
      if (!(token in tokens)) errors.push(`${entry.id}: missing token ${token}`);
    }
    for (const [k, v] of Object.entries(tokens)) {
      if (!SAFE_TOKEN_KEY.test(k)) {
        errors.push(`${entry.id}: invalid token name ${k}`);
      }
      if (typeof v !== 'string' || UNSAFE_CSS_VALUE.test(v)) {
        errors.push(`${entry.id}: unsafe CSS token value for ${k}`);
      }
    }

    for (const [kind, asset] of Object.entries(theme.assets ?? {})) {
      if (typeof asset !== 'string' || !SAFE_ASSET_NAME.test(asset) || asset.includes('..')) {
        errors.push(`${entry.id}: invalid asset filename for ${kind}: ${asset}`);
        continue;
      }
      const assetPath = path.resolve(dir, asset);
      if (!assetPath.startsWith(dir + path.sep)) {
        errors.push(`${entry.id}: asset path escapes theme dir: ${asset}`);
        continue;
      }
      try {
        await fs.access(assetPath);
      } catch {
        errors.push(`${entry.id}: missing asset ${asset}`);
      }
    }

    // Validate all SVG files inside the theme directory
    const dirEntries = await fs.readdir(dir, { withFileTypes: true });
    for (const dirent of dirEntries) {
      if (dirent.isFile() && dirent.name.toLowerCase().endsWith('.svg')) {
        await validateSvgFile(
          path.join(dir, dirent.name),
          `${entry.id}/${dirent.name}`,
          errors,
        );
      }
    }

    for (const [key, limit] of [
      ['hero', 150 * 1024],
      ['wallpaper', 200 * 1024],
    ]) {
      const asset = theme.assets?.[key];
      if (asset && SAFE_ASSET_NAME.test(asset) && asset.toLowerCase().endsWith('.webp')) {
        const stat = await fs.stat(path.join(dir, asset));
        if (stat.size > limit) {
          errors.push(`${entry.id}: ${key} WebP ${stat.size} bytes exceeds ${limit}`);
        }
      }
    }
  } catch (error) {
    errors.push(`${entry.id}: ${error.message}`);
  }
}

if (manifest.length !== 11) {
  errors.push(`manifest must have 11 entries; found ${manifest.length}`);
}
if (manifest.filter((x) => x.badge === 'Top Pick').map((x) => x.id).join() !== 'midnight-rose') {
  errors.push('only midnight-rose may have Top Pick badge');
}
for (const id of [
  'default',
  'midnight-rose',
  'aurora-borealis',
  'cobalt-rush',
  'sakura-bloom',
  'lavender-haze',
  'champagne-noir',
  'neon-circuit',
  'solar-flare',
  'arctic-pearl',
  'ruby-velvet',
]) {
  if (!ids.has(id)) errors.push(`missing expected theme ${id}`);
}

if (errors.length) {
  console.error(errors.map((x) => `✗ ${x}`).join('\n'));
  process.exit(1);
}
console.log(
  `Validated ${manifest.length} themes, schema, tokens, tiers, ids, palettes, assets, SVG safety, and WebP budgets.`,
);

