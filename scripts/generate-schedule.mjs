/**
 * 建置前腳本：掃描所有內容集合中的未來排程發佈時間（publishAt），
 * 產出極簡的 public/schedule.json（僅含 nextPublishAt，不洩漏任何草稿標題或 slug）。
 * 供 workers/cron-rebuild 每小時檢查，僅在有內容到期時才觸發 Workers Builds Deploy Hook。
 */
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import YAML from 'yaml';

const CONTENT_DIRS = ['articles', 'tools', 'design', 'photography'];
const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---/;

async function listMarkdownFiles(dir) {
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    return entries
      .filter((e) => e.isFile() && e.name.endsWith('.md'))
      .map((e) => path.join(dir, e.name));
  } catch {
    return [];
  }
}

async function main() {
  const now = Date.now();
  const futureTimestamps = [];

  for (const dir of CONTENT_DIRS) {
    const fullDir = path.resolve('src/content', dir);
    const files = await listMarkdownFiles(fullDir);

    for (const file of files) {
      const raw = await readFile(file, 'utf8');
      const match = raw.match(FRONTMATTER_RE);
      if (!match) continue;

      let data;
      try {
        data = YAML.parse(match[1]) || {};
      } catch {
        continue;
      }

      if (data.draft === true) continue;
      if (!data.publishAt) continue;

      const ts = Date.parse(String(data.publishAt));
      if (!Number.isNaN(ts) && ts > now) {
        futureTimestamps.push(ts);
      }
    }
  }

  futureTimestamps.sort((a, b) => a - b);
  const nextPublishAt =
    futureTimestamps.length > 0 ? new Date(futureTimestamps[0]).toISOString() : null;

  const output = {
    nextPublishAt,
    pendingCount: futureTimestamps.length,
    generatedAt: new Date(now).toISOString(),
  };

  await mkdir(path.resolve('public'), { recursive: true });
  await writeFile(
    path.resolve('public/schedule.json'),
    JSON.stringify(output, null, 2) + '\n',
    'utf8'
  );

  console.log(
    `[schedule] nextPublishAt=${nextPublishAt ?? 'none'} (pending=${futureTimestamps.length})`
  );
}

main().catch((err) => {
  console.error('[schedule] failed:', err);
  process.exit(1);
});
