import rawCache from '../data/exif-cache.json';

export interface PhotoExif {
  make?: string;
  model?: string;
  lens?: string;
  focalLength?: number;
  fNumber?: number;
  exposureTime?: number;
  iso?: number;
  dateTime?: string;
  width?: number;
  height?: number;
}

const cache = rawCache as Record<string, PhotoExif>;

export function getPhotoExif(src: string): PhotoExif | undefined {
  return cache[src];
}

export function formatExposure(sec?: number): string | null {
  if (!sec || sec <= 0) return null;
  if (sec >= 1) return `${Number(sec.toFixed(1))}s`;
  const denom = Math.round(1 / sec);
  return `1/${denom}s`;
}

export function formatExifSummary(exif?: PhotoExif): string {
  if (!exif) return '';
  const parts: string[] = [];
  if (exif.model) parts.push(exif.model);
  if (exif.lens) parts.push(exif.lens);
  if (exif.focalLength) parts.push(`${Math.round(exif.focalLength)}mm`);
  if (exif.fNumber) parts.push(`f/${Number(exif.fNumber.toFixed(1))}`);
  const shutter = formatExposure(exif.exposureTime);
  if (shutter) parts.push(shutter);
  if (exif.iso) parts.push(`ISO ${exif.iso}`);
  return parts.join(' · ');
}
