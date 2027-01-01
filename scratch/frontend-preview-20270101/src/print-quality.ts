// Estimate pixel density only. This cannot establish that a mockup is original artwork.
export function assessA4Pixels(width: number, height: number) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return null;
  const portrait = Math.min(width / (210 / 25.4), height / (297 / 25.4));
  const landscape = Math.min(width / (297 / 25.4), height / (210 / 25.4));
  const ppi = Math.floor(Math.max(portrait, landscape));
  return { width, height, ppi, meets300Ppi: ppi >= 300 };
}
