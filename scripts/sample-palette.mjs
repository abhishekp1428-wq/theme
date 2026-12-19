import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const imagePath = path.join(root, 'theme-collection/reference/premium-theme-collection.png');
const { data, info } = await sharp(imagePath).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const ids = ['midnight-rose','aurora-borealis','cobalt-rush','sakura-bloom','lavender-haze','champagne-noir','neon-circuit','solar-flare','arctic-pearl','ruby-velvet'];
// Centers of the four rendered palette swatches above each mockup card. Positions
// are measured in native 2230 x 1494 image pixels, not inferred from the UI scale.
const columns = [125, 548, 965, 1384, 1798];
const rows = [255, 836];
const swatchOffsets = [0, 26, 52, 78];
const sampled = {};
for (let index = 0; index < ids.length; index += 1) {
  const x = columns[index % 5];
  const y = rows[Math.floor(index / 5)];
  sampled[ids[index]] = swatchOffsets.map((offset, swatch) => {
    const px = Math.round(x + offset);
    const py = Math.round(y);
    const pos = (py * info.width + px) * info.channels;
    const rgb = [...data.subarray(pos, pos + 3)];
    const hex = `#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
    console.log(`${ids[index]} swatch ${swatch + 1}: pixel (${px}, ${py}) -> ${hex}`);
    return hex;
  });
}
const outputPath = path.join(root, 'theme-collection/palette-samples.json');
await writeFile(outputPath, `${JSON.stringify({ source: 'reference/premium-theme-collection.png', dimensions: `${info.width}x${info.height}`, sampled }, null, 2)}\n`);
