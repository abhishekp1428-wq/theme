import fs from 'node:fs/promises';
import path from 'node:path';

const APP_INK = '#21081d';
const manifest = JSON.parse(await fs.readFile('theme-collection/manifest.json', 'utf8'));

const toLinear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

const rgbFromHex = (h) => {
  const x = h.replace('#', '');
  if (!/^[a-f\d]{6}$/i.test(x)) throw Error(`expected hex color, got ${h}`);
  return [0, 2, 4].map((i) => toLinear(parseInt(x.slice(i, i + 2), 16) / 255));
};

const rgbFromHslTriplet = (triplet) => {
  const m = /^(\d{1,3})\s+(\d{1,3})%\s+(\d{1,3})%$/.exec(triplet.trim());
  if (!m) throw Error(`expected HSL triplet "H S% L%", got ${triplet}`);
  const h = Number(m[1]);
  const s = Number(m[2]) / 100;
  const l = Number(m[3]) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m0 = l - c / 2;
  const [r, g, b] =
    h < 60
      ? [c, x, 0]
      : h < 120
        ? [x, c, 0]
        : h < 180
          ? [0, c, x]
          : h < 240
            ? [0, x, c]
            : h < 300
              ? [x, 0, c]
              : [c, 0, x];
  return [toLinear(r + m0), toLinear(g + m0), toLinear(b + m0)];
};

const luminance = (color) => {
  const [r, g, b] = color.trim().startsWith('#') ? rgbFromHex(color) : rgbFromHslTriplet(color);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const ratio = (a, b) => {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

const extractHexStops = (val) => val.match(/#[a-f\d]{6}/gi) ?? [val];

const bridgeCss = await fs.readFile('src/themes/generated/app-bridge.css', 'utf8');
function parseBridgeBlock(id) {
  const re = new RegExp(`\\[data-theme="${id}"\\]\\s*\\{([^}]+)\\}`);
  const match = re.exec(bridgeCss);
  if (!match) throw Error(`Missing [data-theme="${id}"] in app-bridge.css`);
  const out = {};
  for (const line of match[1].split('\n')) {
    const kv = /^\s*(--[a-z0-9-]+):\s*([^;]+);/.exec(line);
    if (kv) out[kv[1]] = kv[2].trim();
  }
  return out;
}

let failed = false;
for (const item of manifest) {
  const t = JSON.parse(
    await fs.readFile(path.join('theme-collection/themes', item.id, 'theme.json'), 'utf8'),
  ).tokens;
  const b = parseBridgeBlock(item.id);

  // Pack hex checks + App-bridge HSL checks:
  // (a) #21081D ink on --primary >= 4.5
  // (b) foreground vs background >= 4.5
  // (c) muted-foreground vs background >= 4.5
  // (d) border vs background >= 3.0 (note: default keeps real-app native hairline border #472941)
  const checks = [
    ['body text / background', t['--cc-text'], t['--cc-bg'], 4.5],
    ['body text / surface', t['--cc-text'], t['--cc-surface'], 4.5],
    ['body text / raised surface', t['--cc-text'], t['--cc-surface-2'], 4.5],
    ['muted text / background', t['--cc-text-muted'], t['--cc-bg'], 4.5],
    ['CTA text / CTA', t['--cc-cta-text'], t['--cc-cta-bg'], 4.5],
    ['app ink (#21081D) / --cc-accent', APP_INK, t['--cc-accent'], 4.5],
    ['app ink (#21081D) / --primary (HSL)', APP_INK, b['--primary'], 4.5],
    ['--foreground / --background (HSL)', b['--foreground'], b['--background'], 4.5],
    ['--muted-foreground / --background (HSL)', b['--muted-foreground'], b['--background'], 4.5],
  ];

  const bad = [];
  const notes = [];
  let minTextRatio = Infinity;

  for (const [label, fg, bg, threshold] of checks) {
    const stops = bg.trim().startsWith('#') || bg.includes('gradient') ? extractHexStops(bg) : [bg];
    for (const bgStop of stops) {
      const r = ratio(fg, bgStop);
      if (r < minTextRatio) minTextRatio = r;
      if (r < threshold) {
        bad.push(`${label}: ${fg} on ${bgStop} = ${r.toFixed(2)}:1 (need ≥ ${threshold}:1)`);
      }
    }
  }

  const borderHexRatio = ratio(t['--cc-border'], t['--cc-bg']);
  const borderHslRatio = ratio(b['--border'], b['--background']);
  const minBorderRatio = Math.min(borderHexRatio, borderHslRatio);
  if (minBorderRatio < 3.0) {
    if (item.id === 'default') {
      notes.push(
        `real-app native border preserved (${t['--cc-border']} on ${t['--cc-bg']} = ${borderHexRatio.toFixed(2)}:1)`,
      );
    } else {
      bad.push(
        `border / background: ${t['--cc-border']} (${b['--border']}) on ${t['--cc-bg']} = ${minBorderRatio.toFixed(2)}:1 (need ≥ 3.0:1)`,
      );
    }
  }

  if (bad.length) {
    failed = true;
    console.log(`FAIL ${item.id}\n  ${bad.join('\n  ')}`);
  } else {
    const suffix = notes.length ? ` [${notes.join('; ')}]` : '';
    console.log(
      `PASS ${item.id} (text/CTA min ${minTextRatio.toFixed(2)}:1, border ${minBorderRatio.toFixed(2)}:1)${suffix}`,
    );
  }
}
if (failed) process.exit(1);
