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

function hexToHslTriplet(hex, label) {
  const raw = typeof hex === 'string' ? hex.trim().replace(/^#/, '') : '';
  const full =
    /^[0-9a-f]{3}$/i.test(raw)
      ? raw
          .split('')
          .map((c) => c + c)
          .join('')
      : raw;
  if (!/^[0-9a-f]{6}$/i.test(full)) {
    throw new Error(`Expected hex color for ${label}, got: ${String(hex)}`);
  }
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;

  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) {
      h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    } else if (max === g) {
      h = ((b - r) / d + 2) * 60;
    } else {
      h = ((r - g) / d + 4) * 60;
    }
  }

  const hDeg = Math.round(h) % 360;
  const sPct = Math.round(s * 100);
  const lPct = Math.round(l * 100);
  return `${hDeg} ${sPct}% ${lPct}%`;
}

const themesBase = path.resolve(root, 'theme-collection/themes');
const manifest = JSON.parse(
  await fs.readFile(path.join(root, 'theme-collection/manifest.json'), 'utf8'),
);

const css = [];
const bridgeCss = [];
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

  const surface2Hsl = hexToHslTriplet(theme.tokens['--cc-surface-2'], `${item.id}.--cc-surface-2`);
  const accentHsl = hexToHslTriplet(theme.tokens['--cc-accent'], `${item.id}.--cc-accent`);
  const bridgeTokens = {
    '--background': hexToHslTriplet(theme.tokens['--cc-bg'], `${item.id}.--cc-bg`),
    '--card': hexToHslTriplet(theme.tokens['--cc-surface'], `${item.id}.--cc-surface`),
    '--popover': surface2Hsl,
    '--accent': surface2Hsl,
    '--foreground': hexToHslTriplet(theme.tokens['--cc-text'], `${item.id}.--cc-text`),
    '--muted-foreground': hexToHslTriplet(
      theme.tokens['--cc-text-muted'],
      `${item.id}.--cc-text-muted`,
    ),
    '--border': hexToHslTriplet(theme.tokens['--cc-border'], `${item.id}.--cc-border`),
    '--primary': accentHsl,
    '--ring': accentHsl,
  };
  bridgeCss.push(
    `[data-theme="${item.id}"] {\n${Object.entries(bridgeTokens)
      .map(([k, v]) => `  ${k}: ${v};`)
      .join('\n')}\n}`,
  );

  registry.push({ ...item, assets: outputs, effect: theme.effect });
}

const themeInitJs = `(function () {
  const allow = [
${manifest.map((item) => `    '${item.id}',`).join('\n')}
  ];
  let id = 'default';
  try {
    const raw = localStorage.getItem('cc-theme');
    if (
      typeof raw === 'string' &&
      raw.length > 0 &&
      raw.length <= 32 &&
      /^[a-z0-9-]+$/.test(raw) &&
      allow.indexOf(raw) !== -1
    ) {
      id = raw;
    }
  } catch {
    id = 'default';
  }
  document.documentElement.setAttribute('data-theme', id);
})();
`;

await fs.mkdir(path.join(outRoot, 'public'), { recursive: true });
await write(path.join(outRoot, 'public/theme-init.js'), themeInitJs);
await fs.mkdir(path.join(outRoot, 'src/themes/generated'), { recursive: true });
await write(path.join(outRoot, 'src/themes/generated/themes.css'), `${css.join('\n\n')}\n`);
await write(
  path.join(outRoot, 'src/themes/generated/app-bridge.css'),
  `${bridgeCss.join('\n\n')}\n`,
);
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

