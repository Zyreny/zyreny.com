/**
 * 建置前 Node 腳本：使用 Satori + @resvg/resvg-js 自動為網站與每篇文章／作品
 * 產生 1200×630 Open Graph PNG 分享圖（輸出至 public/og/）。
 *
 * 字型來源優先順序：
 * 1. 本機快取 .cache/og-font.otf
 * 2. 環境變數 OG_FONT_URL（建議上傳 NotoSansTC-Bold.otf 至 R2：https://assets.zyreny.com/system/og-font.otf）
 * 3. 本機系統字型（macOS / Linux 常見 TTF/OTF）
 * 4. 線上開源字型（Noto Sans TC / Inter）
 * 若環境完全無可用字型（例如離線 CI 首次執行），會安全略過而不中斷建置。
 */
import { createHash } from 'node:crypto';
import { access, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import YAML from 'yaml';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';

const OUT_DIR = path.resolve('public/og');
const CACHE_DIR = path.resolve('.cache');
const MANIFEST_PATH = path.join(CACHE_DIR, 'og-manifest.json');
const CACHED_FONT_PATH = path.join(CACHE_DIR, 'og-font.ttf');
const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---/;

const CATEGORY_LABELS = {
  articles: 'ARTICLE',
  tools: 'TOOL',
  design: 'DESIGN',
  photography: 'PHOTOGRAPHY',
};

const SYSTEM_FONT_CANDIDATES = [
  '/System/Library/Fonts/Supplemental/Arial Unicode.ttf',
  '/Library/Fonts/Arial Unicode.ttf',
  '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.otf',
  '/usr/share/fonts/truetype/noto/NotoSansTC-Bold.ttf',
  '/System/Library/Fonts/Supplemental/Helvetica.ttf',
];

async function fileExists(p) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

async function resolveFontBuffer() {
  if (await fileExists(CACHED_FONT_PATH)) {
    return readFile(CACHED_FONT_PATH);
  }

  const remoteCandidates = [
    process.env.OG_FONT_URL,
    'https://assets.zyreny.com/system/og-font.otf',
    'https://cdn.jsdelivr.net/gh/notofonts/noto-cjk@main/Sans/SubsetOTF/TC/NotoSansTC-Bold.otf',
  ].filter(Boolean);

  for (const url of remoteCandidates) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.byteLength > 10000) {
          await mkdir(CACHE_DIR, { recursive: true });
          await writeFile(CACHED_FONT_PATH, buf);
          console.log(`[og] Downloaded and cached font from ${url}`);
          return buf;
        }
      }
    } catch {
      // 嘗試下一個來源
    }
  }

  for (const sysPath of SYSTEM_FONT_CANDIDATES) {
    if (await fileExists(sysPath)) {
      console.log(`[og] Using system font: ${sysPath}`);
      return readFile(sysPath);
    }
  }

  return null;
}

async function readJsonSafe(filePath, fallback) {
  try {
    return JSON.parse(await readFile(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

function buildOgElement({ title, subtitle, eyebrow, siteTitle, accent }) {
  return {
    type: 'div',
    props: {
      style: {
        width: '1200px',
        height: '630px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '72px 80px',
        backgroundColor: '#0b0d11',
        backgroundImage: `radial-gradient(circle at 92% 12%, ${accent}33 0%, transparent 48%)`,
        color: '#f1f3f5',
        fontFamily: 'OGFont',
      },
      children: [
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            },
            children: [
              {
                type: 'div',
                props: {
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: '14px',
                    fontSize: '22px',
                    letterSpacing: '0.14em',
                    color: accent,
                    fontWeight: 700,
                  },
                  children: [
                    {
                      type: 'div',
                      props: {
                        style: {
                          width: '12px',
                          height: '12px',
                          borderRadius: '999px',
                          backgroundColor: accent,
                        },
                      },
                    },
                    eyebrow,
                  ],
                },
              },
              {
                type: 'div',
                props: {
                  style: {
                    fontSize: '22px',
                    color: '#98a1b0',
                  },
                  children: 'zyreny.com',
                },
              },
            ],
          },
        },
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              flexDirection: 'column',
              gap: '22px',
              maxWidth: '980px',
            },
            children: [
              {
                type: 'div',
                props: {
                  style: {
                    fontSize: title.length > 26 ? '48px' : '58px',
                    lineHeight: 1.24,
                    fontWeight: 700,
                    color: '#f8fafc',
                  },
                  children: title,
                },
              },
              subtitle
                ? {
                    type: 'div',
                    props: {
                      style: {
                        fontSize: '26px',
                        lineHeight: 1.5,
                        color: '#98a1b0',
                      },
                      children:
                        subtitle.length > 72 ? `${subtitle.slice(0, 72)}…` : subtitle,
                    },
                  }
                : null,
            ].filter(Boolean),
          },
        },
        {
          type: 'div',
          props: {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderTop: '1px solid #222834',
              paddingTop: '28px',
              fontSize: '22px',
              color: '#cbd5e1',
            },
            children: [
              siteTitle,
              {
                type: 'div',
                props: {
                  style: {
                    width: '64px',
                    height: '4px',
                    borderRadius: '999px',
                    backgroundColor: accent,
                  },
                },
              },
            ],
          },
        },
      ],
    },
  };
}

async function collectItems(siteTitle, siteDescription) {
  const isPreview = process.env.SITE_MODE === 'preview';
  const now = Date.now();
  const items = [
    {
      filename: 'default.png',
      eyebrow: 'PORTFOLIO & JOURNAL',
      title: siteTitle,
      subtitle: siteDescription,
    },
  ];

  for (const category of Object.keys(CATEGORY_LABELS)) {
    const dir = path.resolve('src/content', category);
    let entries = [];
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
      const raw = await readFile(path.join(dir, entry.name), 'utf8');
      const match = raw.match(FRONTMATTER_RE);
      if (!match) continue;
      let data;
      try {
        data = YAML.parse(match[1]) || {};
      } catch {
        continue;
      }

      if (!isPreview) {
        if (data.draft === true) continue;
        if (data.publishAt && Date.parse(String(data.publishAt)) > now) continue;
      }

      // 若後台已指定手動覆蓋圖則無須產生
      if (data.ogImage && String(data.ogImage).trim() !== '') continue;

      const slug = (data.slug || entry.name.replace(/\.md$/i, '')).trim();
      items.push({
        filename: `${category}-${slug}.png`,
        eyebrow: CATEGORY_LABELS[category],
        title: String(data.title || slug),
        subtitle: String(data.summary || ''),
      });
    }
  }

  return items;
}

async function main() {
  const fontBuffer = await resolveFontBuffer();
  if (!fontBuffer) {
    console.warn('[og] No font available (offline & no system font found); skipping OG PNG generation.');
    return;
  }

  const theme = await readJsonSafe(path.resolve('src/content/settings/theme.json'), {});
  const site = await readJsonSafe(path.resolve('src/content/settings/site.json'), {});
  const accent = theme?.colors?.light?.accent || '#2885e2';
  const siteTitle = site?.title || 'Zyreny';
  const siteDescription = site?.description || '';

  const manifest = await readJsonSafe(MANIFEST_PATH, {});
  const items = await collectItems(siteTitle, siteDescription);

  await mkdir(OUT_DIR, { recursive: true });
  await mkdir(CACHE_DIR, { recursive: true });

  let generated = 0;
  let skipped = 0;

  for (const item of items) {
    const outPath = path.join(OUT_DIR, item.filename);
    const hash = createHash('sha256')
      .update(JSON.stringify({ ...item, siteTitle, accent }))
      .digest('hex')
      .slice(0, 16);

    if (manifest[item.filename] === hash && (await fileExists(outPath))) {
      skipped++;
      continue;
    }

    const svg = await satori(
      buildOgElement({
        title: item.title,
        subtitle: item.subtitle,
        eyebrow: item.eyebrow,
        siteTitle,
        accent,
      }),
      {
        width: 1200,
        height: 630,
        fonts: [
          {
            name: 'OGFont',
            data: fontBuffer,
            weight: 700,
            style: 'normal',
          },
        ],
      }
    );

    const resvg = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } });
    const png = resvg.render().asPng();
    await writeFile(outPath, png);
    manifest[item.filename] = hash;
    generated++;
  }

  await writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  console.log(`[og] Generated ${generated} PNG(s), reused ${skipped} cached PNG(s).`);
}

main().catch((err) => {
  console.error('[og] failed:', err);
  process.exit(1);
});
