// TEMP FROM MOCKUP: Lab-only script to crop header+hero art strips from the reference mockup.
// Do not include public/lab-temp or this script in the production theme pack.
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const REF_PATH = path.join(ROOT, 'theme-collection/reference/premium-theme-collection.png');
const OUT_DIR = path.join(ROOT, 'public/lab-temp');

// Reference image dimensions: 2230 x 1494
// 5 columns x 2 rows. Each phone card is ~382px wide.
// Header + hero art strip spans from the top of the phone card to just above the glass card.
const CARD_WIDTH = 382;
const HERO_HEIGHT = 270;

const CROPS = [
  // Row 1 (y = 292)
  { id: 'midnight-rose', left: 82, top: 292 },
  { id: 'aurora-borealis', left: 502, top: 292 },
  { id: 'cobalt-rush', left: 922, top: 292 },
  { id: 'sakura-bloom', left: 1342, top: 292 },
  { id: 'lavender-haze', left: 1762, top: 292 },
  // Row 2 (y = 844)
  { id: 'champagne-noir', left: 82, top: 844 },
  { id: 'neon-circuit', left: 502, top: 844 },
  { id: 'solar-flare', left: 922, top: 844 },
  { id: 'arctic-pearl', left: 1342, top: 844 },
  { id: 'ruby-velvet', left: 1762, top: 844 },
];

await fs.mkdir(OUT_DIR, { recursive: true });

for (const crop of CROPS) {
  const outPath = path.join(OUT_DIR, `${crop.id}-hero.webp`);
  await sharp(REF_PATH)
    .extract({
      left: crop.left,
      top: crop.top,
      width: CARD_WIDTH,
      height: HERO_HEIGHT,
    })
    .webp({ quality: 86 })
    .toFile(outPath);
  console.log(`Cropped ${crop.id} -> ${path.relative(ROOT, outPath)}`);
}
