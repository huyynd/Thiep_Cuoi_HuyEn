import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { wedding } from '../src/config/wedding.js';
import { galleryImagePath, galleryImageVariants } from '../src/lib/galleryImages.js';

const publicDirectory = new URL('../public/', import.meta.url);
const publicFile = (path) => fileURLToPath(new URL(path.slice(1), publicDirectory));

for (const photo of wedding.momentPhotos) {
  const source = sharp(publicFile(photo)).autoOrient();
  for (const [variant, { size, quality }] of Object.entries(galleryImageVariants)) {
    const output = publicFile(galleryImagePath(photo, variant));
    await mkdir(dirname(output), { recursive: true });
    await source.clone()
      .resize({ width: size, height: size, fit: 'inside', withoutEnlargement: true })
      .webp({ quality })
      .toFile(output);
  }
}

console.log(`Đã tối ưu ${wedding.momentPhotos.length} ảnh Gallery (3 kích thước mỗi ảnh).`);
