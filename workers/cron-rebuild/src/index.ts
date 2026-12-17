/**
 * Smart Cron Rebuild Worker
 * 每小時讀取正式站的 /schedule.json，僅在有非草稿排程內容到達發佈時間時，
 * 才呼叫 Cloudflare Workers Builds Deploy Hook 觸發重建，避免浪費免費建置額度。
 *
 * 部署前設定 Secret：
 *   npx wrangler secret put DEPLOY_HOOK_URL --config workers/cron-rebuild/wrangler.jsonc
 */

interface Env {
  SCHEDULE_URL: string;
  DEPLOY_HOOK_URL: string;
}

interface SchedulePayload {
  nextPublishAt: string | null;
  pendingCount?: number;
  generatedAt?: string;
}

export default {
  async scheduled(_controller: unknown, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }) {
    ctx.waitUntil(runScheduleCheck(env));
  },
};

async function runScheduleCheck(env: Env): Promise<void> {
  if (!env.SCHEDULE_URL || !env.DEPLOY_HOOK_URL) {
    console.error('[cron-rebuild] Missing SCHEDULE_URL or DEPLOY_HOOK_URL');
    return;
  }

  const res = await fetch(env.SCHEDULE_URL, {
    headers: { 'Cache-Control': 'no-cache' },
  });

  if (!res.ok) {
    console.error(`[cron-rebuild] Failed to fetch schedule.json: ${res.status}`);
    return;
  }

  const data = (await res.json()) as SchedulePayload;
  if (!data.nextPublishAt) {
    console.log('[cron-rebuild] No scheduled items pending; skipping build.');
    return;
  }

  const targetTs = Date.parse(data.nextPublishAt);
  if (Number.isNaN(targetTs)) {
    console.error('[cron-rebuild] Invalid nextPublishAt timestamp:', data.nextPublishAt);
    return;
  }

  const now = Date.now();
  if (now < targetTs) {
    console.log(
      `[cron-rebuild] Next scheduled publish at ${data.nextPublishAt} (not due yet); skipping.`
    );
    return;
  }

  console.log(`[cron-rebuild] Scheduled publish due (${data.nextPublishAt}); triggering Deploy Hook.`);
  const hookRes = await fetch(env.DEPLOY_HOOK_URL, { method: 'POST' });
  if (!hookRes.ok) {
    console.error(`[cron-rebuild] Deploy Hook failed: ${hookRes.status} ${hookRes.statusText}`);
    return;
  }
  console.log('[cron-rebuild] Deploy Hook triggered successfully.');
}
