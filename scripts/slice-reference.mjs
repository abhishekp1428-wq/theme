// TEMP FROM MOCKUP: Lab-only script to analyze theme-collection/reference/premium-theme-collection.png,
// detect phone card borders, header, and footer bar, and output crops + contact-sheet.png.
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const REF_PATH = path.join(ROOT, 'theme-collection/reference/premium-theme-collection.png');
const OUT_DIR = path.join(ROOT, 'public/lab-temp/ref');
const REGIONS_PATH = path.join(ROOT, 'scripts/reference-regions.json');

const { data, info } = await sharp(REF_PATH).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width, height, channels } = info; // 2230 x 1494

function lum(x, y) {
  const i = (y * width + x) * channels;
  return 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
}

// Detect horizontal bands for Row 1 and Row 2 phone cards by scanning bright border edges
// along the middle of the first column (x = 200..340).
function findCardVerticalBounds(yStart, yEnd) {
  let top = yStart;
  for (let y = yStart; y < yEnd; y++) {
    let bright = 0;
    for (let x = 180; x <= 360; x += 4) {
      if (lum(x, y) > 75) bright++;
    }
    if (bright > 25) {
      top = y;
      break;
    }
  }
  let bottom = yEnd;
  for (let y = yEnd; y > top + 200; y--) {
    let bright = 0;
    for (let x = 180; x <= 360; x += 4) {
      if (lum(x, y) > 75) bright++;
    }
    if (bright > 25) {
      bottom = y;
      break;
    }
  }
  return { top, height: bottom - top + 1 };
}

// Detect 5 column x-ranges by scanning vertical brightness across Row 1 middle (y = 420..620)
function findColumnBounds() {
  const colBright = new Float64Array(width);
  for (let x = 0; x < width; x++) {
    let sum = 0;
    for (let y = 380; y <= 650; y += 3) {
      sum += lum(x, y);
    }
    colBright[x] = sum / 91;
  }
  // Find 5 contiguous spans where average brightness > 13
  const spans = [];
  let inSpan = false;
  let start = 0;
  for (let x = 40; x < width - 40; x++) {
    if (!inSpan && colBright[x] > 13) {
      inSpan = true;
      start = x;
    } else if (inSpan && colBright[x] <= 13) {
      if (x - start > 280) {
        spans.push({ left: start, width: x - start });
      }
      inSpan = false;
    }
  }
  if (inSpan && width - 40 - start > 280) {
    spans.push({ left: start, width: width - 40 - start });
  }
  return spans.slice(0, 5);
}

const row1Y = findCardVerticalBounds(250, 770);
const row2Y = findCardVerticalBounds(810, 1330);
const cols = findColumnBounds();

const regions = {
  meta: {
    marker: 'TEMP FROM MOCKUP',
    source: 'theme-collection/reference/premium-theme-collection.png',
    width,
    height,
  },
  header: { left: 40, top: 24, width: width - 80, height: 160 },
  footer: { left: 40, top: 1335, width: width - 80, height: 135 },
  phones: [
    ...cols.map((c, idx) => ({ index: idx + 1, left: c.left, top: row1Y.top, width: c.width, height: row1Y.height })),
    ...cols.map((c, idx) => ({ index: idx + 6, left: c.left, top: row2Y.top, width: c.width, height: row2Y.height })),
  ],
};

await fs.mkdir(OUT_DIR, { recursive: true });
await fs.writeFile(REGIONS_PATH, `${JSON.stringify(regions, null, 2)}\n`);

await sharp(REF_PATH).extract(regions.header).png().toFile(path.join(OUT_DIR, 'header.png'));
await sharp(REF_PATH).extract(regions.footer).png().toFile(path.join(OUT_DIR, 'footer.png'));

const phoneBuffers = [];
for (const p of regions.phones) {
  const num = String(p.index).padStart(2, '0');
  const outPath = path.join(OUT_DIR, `phone-${num}.png`);
  await sharp(REF_PATH).extract({ left: p.left, top: p.top, width: p.width, height: p.height }).png().toFile(outPath);

  const thumb = await sharp(outPath).resize(220, 280, { fit: 'contain', background: '#0b0414' }).toBuffer();
  const badgeSvg = Buffer.from(
    `<svg width="220" height="280"><rect x="6" y="6" width="38" height="26" rx="8" fill="#ff3b9a"/><text x="25" y="24" font-family="sans-serif" font-size="15" font-weight="bold" fill="#fff" text-anchor="middle">${p.index}</text></svg>`,
  );
  const labeled = await sharp(thumb).composite([{ input: badgeSvg, top: 0, left: 0 }]).png().toBuffer();
  phoneBuffers.push({
    input: labeled,
    left: 20 + ((p.index - 1) % 5) * 236,
    top: p.index <= 5 ? 20 : 316,
  });
}

await sharp({
  create: { width: 1200, height: 616, channels: 4, background: '#090312' },
})
  .composite(phoneBuffers)
  .png()
  .toFile(path.join(OUT_DIR, 'contact-sheet.png'));

console.log('Saved regions to scripts/reference-regions.json and crops + contact-sheet.png to public/lab-temp/ref/');
