import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { wedding } from '../src/config/wedding.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const guests = JSON.parse(fs.readFileSync(path.join(root, 'src/data/guests.generated.json'), 'utf8'));
const index = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8');
const destination = path.join(root, 'dist/moi');
fs.mkdirSync(destination, { recursive: true });

function escapeHtml(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}
function setMeta(html, attribute, key, value) {
  const pattern = new RegExp(`(<meta ${attribute}="${key}" content=")[^"]*(")`);
  if (!pattern.test(html)) throw new Error(`Không tìm thấy thẻ meta: ${key}`);
  return html.replace(pattern, (_tag, start, end) => start + escapeHtml(value) + end);
}

for (const guest of guests) {
  const heading = `Thiệp cưới ${wedding.groom} & ${wedding.bride} kính mời ${guest.name}`;
  const description = `Trân trọng kính mời ${guest.name} đến chung vui cùng ${wedding.groom} & ${wedding.bride} vào ${wedding.dateLabel}.`;
  const url = `${wedding.siteUrl.replace(/\/+$/, '')}/moi/${guest.slug}`;
  let html = index.replace(/<title>[^<]*<\/title>/, () => `<title>${escapeHtml(heading)}</title>`);
  html = setMeta(html, 'name', 'description', description);
  html = setMeta(html, 'property', 'og:title', heading);
  html = setMeta(html, 'property', 'og:description', description);
  html = setMeta(html, 'name', 'twitter:title', heading);
  html = setMeta(html, 'name', 'twitter:description', description);
  html = setMeta(html, 'property', 'og:url', url);
  // Generate an index page in each guest folder so the public URL
  // `/moi/<guest-slug>` is resolved directly by Vercel (and other static
  // hosts) without relying on their optional clean-URL behaviour.
  const guestDirectory = path.join(destination, guest.slug);
  fs.mkdirSync(guestDirectory, { recursive: true });
  fs.writeFileSync(path.join(guestDirectory, 'index.html'), html, 'utf8');
}
console.log(`✓ Tạo ${guests.length} trang HTML tĩnh, mỗi trang có tiêu đề chia sẻ riêng.`);
