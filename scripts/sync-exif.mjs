/**
 * 建置前腳本：掃描攝影系列中的照片 URL，優先使用 64KB Range Request 從 R2 讀取 EXIF，
 * 並將結果快取至 src/data/exif-cache.json，避免重複下載並脫離 workerd 限制。
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import YAML from 'yaml';
import exifr from 'exifr';

const PHOTO_DIR = path.resolve('src/content/photography');
const CACHE_PATH = path.resolve('src/data/exif-cache.json');
const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---/;

async function loadCache() {
  try {
    const raw = await readFile(CACHE_PATH, 'utf8');
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

async function fetchExifForUrl(url) {
  if (!/^https?:\/\//i.test(url)) return null;

  const parseOptions = {
    pick: [
      'Make',
      'Model',
      'LensModel',
      'FocalLength',
      'FNumber',
      'ExposureTime',
      'ISO',
      'DateTimeOriginal',
      'ExifImageWidth',
      'ExifImageHeight',
      'ImageWidth',
      'ImageHeight',
    ],
  };

  try {
    // 優先使用 Range Request 只取前 64KB 標頭，省流量且速度快
    let res = await fetch(url, { headers: { Range: 'bytes=0-65535' } });
    if (!res.ok && res.status !== 206) {
      return null;
    }
    let buf = new Uint8Array(await res.arrayBuffer());
    let parsed = await exifr.parse(buf, parseOptions).catch(() => null);

    // 若 64KB 標頭解析不到（例如 EXIF 位於檔案後段），改抓全檔一次
    if (!parsed && res.status === 206) {
      res = await fetch(url);
      if (res.ok) {
        buf = new Uint8Array(await res.arrayBuffer());
        parsed = await exifr.parse(buf, parseOptions).catch(() => null);
      }
    }

    if (!parsed) return {};

    const entry = {};
    if (parsed.Make) entry.make = String(parsed.Make).trim();
    if (parsed.Model) entry.model = String(parsed.Model).trim();
    if (parsed.LensModel) entry.lens = String(parsed.LensModel).trim();
    if (typeof parsed.FocalLength === 'number') entry.focalLength = parsed.FocalLength;
    if (typeof parsed.FNumber === 'number') entry.fNumber = parsed.FNumber;
    if (typeof parsed.ExposureTime === 'number') entry.exposureTime = parsed.ExposureTime;
    if (typeof parsed.ISO === 'number') entry.iso = parsed.ISO;
    if (parsed.DateTimeOriginal instanceof Date) {
      entry.dateTime = parsed.DateTimeOriginal.toISOString();
    }
    const width = parsed.ExifImageWidth || parsed.ImageWidth;
    const height = parsed.ExifImageHeight || parsed.ImageHeight;
    if (typeof width === 'number') entry.width = width;
    if (typeof height === 'number') entry.height = height;

    return entry;
  } catch (err) {
    console.warn(`[exif] Skipping ${url}: ${err.message}`);
    return null;
  }
}

async function main() {
  const cache = await loadCache();
  let files = [];
  try {
    const entries = await readdir(PHOTO_DIR, { withFileTypes: true });
    files = entries
      .filter((e) => e.isFile() && e.name.endsWith('.md'))
      .map((e) => path.join(PHOTO_DIR, e.name));
  } catch {
    console.log('[exif] No photography directory found; skipping.');
    return;
  }

  const urls = new Set();
  for (const file of files) {
    const raw = await readFile(file, 'utf8');
    const match = raw.match(FRONTMATTER_RE);
    if (!match) continue;
    try {
      const data = YAML.parse(match[1]) || {};
      if (Array.isArray(data.photos)) {
        for (const p of data.photos) {
          if (p?.src && /^https?:\/\//i.test(p.src)) urls.add(p.src);
        }
      }
    } catch {
      continue;
    }
  }

  let updated = 0;
  for (const url of urls) {
    if (Object.prototype.hasOwnProperty.call(cache, url)) continue;
    const exif = await fetchExifForUrl(url);
    if (exif !== null) {
      cache[url] = exif;
      updated++;
    }
  }

  if (updated > 0) {
    await writeFile(CACHE_PATH, JSON.stringify(cache, null, 2) + '\n', 'utf8');
  }
  console.log(`[exif] Checked ${urls.size} photos, updated ${updated} entries.`);
}

main().catch((err) => {
  console.error('[exif] failed:', err);
  process.exit(1);
});
