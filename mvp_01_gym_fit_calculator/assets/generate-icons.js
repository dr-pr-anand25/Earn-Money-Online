/**
 * Generate PWA and Chrome Extension icons from SVG
 * Run: node assets/generate-icons.js
 * Requires: npm install sharp
 */

const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const svgPath = path.join(__dirname, 'icon.svg');
const svgBuffer = fs.readFileSync(svgPath);

// PWA icons
const pwaSizes = [72, 96, 128, 144, 152, 192, 384, 512];

// Chrome Extension icons
const extSizes = [16, 32, 48, 128];

async function generateIcons() {
  const pwaDir = path.join(__dirname, '..', 'src', 'assets');
  const extDir = path.join(__dirname, '..', 'extension', 'assets');

  // Create directories
  for (const dir of [pwaDir, extDir]) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  console.log('Generating PWA icons...');
  for (const size of pwaSizes) {
    const outputPath = path.join(pwaDir, `icon-${size}.png`);
    await sharp(svgBuffer)
      .resize(size, size, { fit: 'contain', background: { r: 26, g: 26, b: 46, alpha: 1 } })
      .png()
      .toFile(outputPath);
    console.log(`  ✓ icon-${size}.png`);
  }

  console.log('Generating Chrome Extension icons...');
  for (const size of extSizes) {
    const outputPath = path.join(extDir, `icon-${size}.png`);
    await sharp(svgBuffer)
      .resize(size, size, { fit: 'contain', background: { r: 26, g: 26, b: 46, alpha: 1 } })
      .png()
      .toFile(outputPath);
    console.log(`  ✓ icon-${size}.png`);
  }

  // Generate maskable icon (512x512 with safe zone)
  await sharp(svgBuffer)
    .resize(512, 512, { fit: 'contain', background: { r: 26, g: 26, b: 46, alpha: 1 } })
    .png()
    .toFile(path.join(pwaDir, 'icon-512-maskable.png'));
  console.log('  ✓ icon-512-maskable.png');

  // Generate Apple touch icon
  await sharp(svgBuffer)
    .resize(180, 180, { fit: 'contain', background: { r: 26, g: 26, b: 46, alpha: 1 } })
    .png()
    .toFile(path.join(pwaDir, 'apple-touch-icon.png'));
  console.log('  ✓ apple-touch-icon.png');

  console.log('\nAll icons generated!');
  console.log(`PWA icons: ${pwaDir}`);
  console.log(`Extension icons: ${extDir}`);
}

generateIcons().catch(console.error);