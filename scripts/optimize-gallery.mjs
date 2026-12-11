import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { wedding } from '../src/config/wedding.js';
import { galleryImagePath, galleryImageVariants } from '../src/lib/galleryImages.js';

const publicDirectory = new URL('../public/', import.meta.url);
const publicFile = (path) => fileURLToPath(new URL(path.slice(1), publicDirectory));

const galleryVariants = Object.entries(galleryImageVariants);
const pageVariants = [['preview', galleryImageVariants.preview]];
const jobs = [
  ...wedding.momentPhotos.map(photo => [photo, galleryVariants]),
  [wedding.coverPhoto, pageVariants],
  [wedding.thanksPhoto, pageVariants],
];

for (const [photo, variants] of jobs) {
  const source = sharp(publicFile(photo)).autoOrient();
  for (const [variant, { size, quality }] of variants) {
    const output = publicFile(galleryImagePath(photo, variant));
    await mkdir(dirname(output), { recursive: true });
    await source.clone()
      .resize({ width: size, height: size, fit: 'inside', withoutEnlargement: true })
      .webp({ quality })
      .toFile(output);
  }
}

const shareOutput = publicFile(new URL(wedding.shareImageUrl).pathname);
await mkdir(dirname(shareOutput), { recursive: true });
const shareImage = await sharp(publicFile(wedding.sharePhoto)).autoOrient()
  .resize({ width: 1200, height: 630, fit: 'cover', position: 'north' })
  .jpeg({ quality: 78, mozjpeg: true })
  .toFile(shareOutput);

console.log(`Đã tối ưu ${wedding.momentPhotos.length} ảnh Gallery, ảnh bìa và ảnh cảm ơn.`);
console.log(`Ảnh xem trước khi chia sẻ: ${Math.round(shareImage.size / 1000)} KB.`);
