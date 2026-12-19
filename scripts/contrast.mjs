import fs from 'node:fs/promises';
import path from 'node:path';

const manifest = JSON.parse(await fs.readFile('theme-collection/manifest.json', 'utf8'));
const rgb = (h) => {
  const x = h.replace('#', '');
  if (!/^[a-f\d]{6}$/i.test(x)) throw Error(`expected hex color, got ${h}`);
  return [0, 2, 4]
    .map((i) => parseInt(x.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
};
const luminance = (h) => {
  const [r, g, b] = rgb(h);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const extractHexStops = (val) => val.match(/#[a-f\d]{6}/gi) ?? [val];

let failed = false;
for (const item of manifest) {
  const t = JSON.parse(
    await fs.readFile(path.join('theme-collection/themes', item.id, 'theme.json'), 'utf8'),
  ).tokens;
  const checks = [
    ['body text / background', t['--cc-text'], t['--cc-bg']],
    ['body text / surface', t['--cc-text'], t['--cc-surface']],
    ['body text / raised surface', t['--cc-text'], t['--cc-surface-2']],
    ['muted text / background', t['--cc-text-muted'], t['--cc-bg']],
    ['CTA text / CTA', t['--cc-cta-text'], t['--cc-cta-bg']],
  ];
  const bad = [];
  let minRatio = Infinity;
  for (const [label, fg, bg] of checks) {
    for (const bgStop of extractHexStops(bg)) {
      const r = ratio(fg, bgStop);
      if (r < minRatio) minRatio = r;
      if (r < 4.5) bad.push(`${label}: ${fg} on ${bgStop} = ${r.toFixed(2)}:1`);
    }
  }
  if (bad.length) {
    failed = true;
    console.log(`FAIL ${item.id}\n  ${bad.join('\n  ')}`);
  } else {
    console.log(`PASS ${item.id} (minimum ${minRatio.toFixed(2)}:1)`);
  }
}
if (failed) process.exit(1);
