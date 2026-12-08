export const galleryImageVariants = {
  thumb: { size: 300, quality: 75 },
  preview: { size: 1440, quality: 82 },
  detail: { size: 2400, quality: 87 },
};

export function galleryImagePath(original, variant) {
  const slash = original.lastIndexOf('/');
  const name = original.slice(slash + 1).replace(/\.[^.]+$/, '');
  return `${original.slice(0, slash + 1)}web/${name}-${variant}.webp`;
}
