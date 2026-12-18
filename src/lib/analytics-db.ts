import { siteSettings } from './settings';

const VALID_ID_RE = /^(articles|tools|design|photography)\/[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function normalizeContentId(raw: string | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (!VALID_ID_RE.test(cleaned)) return null;
  return cleaned;
}

export function isAllowedOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true; // 同源非 CORS 或直接測試
  try {
    const reqUrl = new URL(request.url);
    const originUrl = new URL(origin);
    if (originUrl.origin === reqUrl.origin) return true;
    const host = originUrl.hostname;
    return (
      host === 'zyreny.com' ||
      host === 'www.zyreny.com' ||
      host === 'preview.zyreny.com' ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.endsWith('.workers.dev')
    );
  } catch {
    return false;
  }
}

export async function computeVisitorHash(
  request: Request,
  salt: string
): Promise<string> {
  const ip =
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown';
  const ua = request.headers.get('user-agent') || 'unknown';
  const payload = new TextEncoder().encode(`${ip}|${ua}|${salt}`);
  const digest = await crypto.subtle.digest('SHA-256', payload);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export interface ContentStats {
  views: number;
  likes: number;
  liked: boolean;
}

export async function getContentStats(
  db: D1Database,
  id: string,
  visitorHash: string
): Promise<ContentStats> {
  const [counter, likeRow] = await Promise.all([
    db
      .prepare('SELECT views, likes FROM counters WHERE id = ?')
      .bind(id)
      .first<{ views: number; likes: number }>(),
    db
      .prepare('SELECT 1 AS ok FROM likes_seen WHERE id = ? AND visitor_hash = ?')
      .bind(id, visitorHash)
      .first<{ ok: number }>(),
  ]);

  return {
    views: counter?.views ?? 0,
    likes: counter?.likes ?? 0,
    liked: Boolean(likeRow?.ok),
  };
}

export async function recordContentView(
  db: D1Database,
  id: string,
  visitorHash: string,
  dedupeHours = siteSettings.viewDedupeHours
): Promise<{ views: number; likes: number; liked: boolean; counted: boolean }> {
  const nowSec = Math.floor(Date.now() / 1000);
  const expiresAt = nowSec + Math.max(1, dedupeHours) * 3600;

  const existing = await db
    .prepare('SELECT expires_at FROM views_seen WHERE id = ? AND visitor_hash = ?')
    .bind(id, visitorHash)
    .first<{ expires_at: number }>();

  let counted = false;

  if (!existing || existing.expires_at <= nowSec) {
    counted = true;
    await db.batch([
      db
        .prepare(
          `INSERT INTO views_seen (id, visitor_hash, expires_at)
           VALUES (?, ?, ?)
           ON CONFLICT(id, visitor_hash) DO UPDATE SET expires_at = excluded.expires_at`
        )
        .bind(id, visitorHash, expiresAt),
      db
        .prepare(
          `INSERT INTO counters (id, views, likes, updated_at)
           VALUES (?, 1, 0, ?)
           ON CONFLICT(id) DO UPDATE SET views = views + 1, updated_at = excluded.updated_at`
        )
        .bind(id, nowSec),
      // 順手清理過期紀錄，維持 views_seen 表精簡
      db
        .prepare(
          `DELETE FROM views_seen WHERE rowid IN (
             SELECT rowid FROM views_seen WHERE expires_at < ? LIMIT 50
           )`
        )
        .bind(nowSec),
    ]);
  }

  const stats = await getContentStats(db, id, visitorHash);
  return { ...stats, counted };
}

export async function recordContentLike(
  db: D1Database,
  id: string,
  visitorHash: string
): Promise<{ likes: number; liked: boolean; newlyLiked: boolean }> {
  const nowSec = Math.floor(Date.now() / 1000);

  const insertRes = await db
    .prepare(
      'INSERT OR IGNORE INTO likes_seen (id, visitor_hash, created_at) VALUES (?, ?, ?)'
    )
    .bind(id, visitorHash, nowSec)
    .run();

  const newlyLiked = Number(insertRes.meta?.changes ?? 0) > 0;

  if (newlyLiked) {
    await db
      .prepare(
        `INSERT INTO counters (id, views, likes, updated_at)
         VALUES (?, 0, 1, ?)
         ON CONFLICT(id) DO UPDATE SET likes = likes + 1, updated_at = excluded.updated_at`
      )
      .bind(id, nowSec)
      .run();
  }

  const counter = await db
    .prepare('SELECT likes FROM counters WHERE id = ?')
    .bind(id)
    .first<{ likes: number }>();

  return {
    likes: counter?.likes ?? 0,
    liked: true,
    newlyLiked,
  };
}

export async function removeContentLike(
  db: D1Database,
  id: string,
  visitorHash: string
): Promise<{ likes: number; liked: boolean; removed: boolean }> {
  const nowSec = Math.floor(Date.now() / 1000);

  const deleteRes = await db
    .prepare('DELETE FROM likes_seen WHERE id = ? AND visitor_hash = ?')
    .bind(id, visitorHash)
    .run();

  const removed = Number(deleteRes.meta?.changes ?? 0) > 0;

  if (removed) {
    await db
      .prepare(
        `UPDATE counters
         SET likes = MAX(0, likes - 1), updated_at = ?
         WHERE id = ?`
      )
      .bind(nowSec, id)
      .run();
  }

  const counter = await db
    .prepare('SELECT likes FROM counters WHERE id = ?')
    .bind(id)
    .first<{ likes: number }>();

  return {
    likes: counter?.likes ?? 0,
    liked: false,
    removed,
  };
}
