import { getCollection, type CollectionEntry } from 'astro:content';
import { homeSettings } from './settings';

export type WorkCategory = 'tools' | 'design' | 'photography' | 'articles';
export type ArticleCategory = 'report' | 'opinion' | 'art' | 'tech' | 'essay';

export const ARTICLE_CATEGORY_META: Record<
  ArticleCategory,
  { label: string; description: string }
> = {
  report: {
    label: '報導',
    description: '深度報導、專題調查與學術研究整理。',
  },
  opinion: {
    label: '觀點',
    description: '對科技、設計、社會與議題的觀察與評論。',
  },
  art: {
    label: '藝術',
    description: '平面設計、視覺系統、攝影美學與創作思考。',
  },
  tech: {
    label: '技術',
    description: '網頁前端、系統架構、工具開發與實作紀錄。',
  },
  essay: {
    label: '隨筆',
    description: '日常思考、閱讀筆記與階段性生活紀錄。',
  },
};

export const WORK_CATEGORY_META: Record<
  WorkCategory,
  { label: string; description: string }
> = {
  tools: {
    label: '程式',
    description: '網頁應用、開發工具與實驗性程式作品。',
  },
  design: {
    label: '設計',
    description: '視覺識別、海報排版與 UI/UX 設計作品。',
  },
  photography: {
    label: '攝影',
    description: '以系列策展的紀實與街頭影像記錄。',
  },
  articles: {
    label: '文章',
    description: '精選的學術報告、專題研究與深度報導文章。',
  },
};

export function isPreviewMode(): boolean {
  return (
    import.meta.env.SITE_MODE === 'preview' ||
    (typeof process !== 'undefined' && process.env?.SITE_MODE === 'preview')
  );
}

export interface VisibilityMeta {
  draft: boolean;
  publishAt?: Date;
}

export function isScheduledFuture(data: VisibilityMeta, now = new Date()): boolean {
  return Boolean(data.publishAt && data.publishAt.getTime() > now.getTime());
}

/**
 * 單一可見性守門函式：
 * - 預覽站（SITE_MODE=preview）：全部可見
 * - 正式站（SITE_MODE=production）：排除 draft 與尚未到達 publishAt 的內容
 */
export function isVisible(entry: { data: VisibilityMeta }, now = new Date()): boolean {
  if (isPreviewMode()) return true;
  if (entry.data.draft) return false;
  if (isScheduledFuture(entry.data, now)) return false;
  return true;
}

export function getEntrySlug(entry: { id: string; data: { slug?: string } }): string {
  if (entry.data.slug) return entry.data.slug;
  return entry.id.replace(/\.md$/i, '').replace(/^.*\//, '');
}

/**
 * 將標籤或系列名稱轉為安全的單層 URL slug（避免斜線 `/` 或空白造成動態路由錯誤）。
 */
export function slugifyTaxonomy(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[/\\]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export interface UnifiedWorkItem {
  category: WorkCategory;
  slug: string;
  href: string;
  contentId: string;
  title: string;
  date: Date;
  cover?: string;
  coverAlt: string;
  summary: string;
  tags: string[];
  featured: boolean;
  draft: boolean;
  publishAt?: Date;
  metaBadge?: string;
}

function byDateDesc<T extends { date: Date }>(a: T, b: T): number {
  return b.date.getTime() - a.date.getTime();
}

export async function getVisibleTools(): Promise<CollectionEntry<'tools'>[]> {
  const items = await getCollection('tools');
  return items
    .filter((entry) => isVisible(entry))
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export async function getVisibleDesign(): Promise<CollectionEntry<'design'>[]> {
  const items = await getCollection('design');
  return items
    .filter((entry) => isVisible(entry))
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export async function getVisiblePhotography(): Promise<CollectionEntry<'photography'>[]> {
  const items = await getCollection('photography');
  return items
    .filter((entry) => isVisible(entry))
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export async function getVisibleArticles(): Promise<CollectionEntry<'articles'>[]> {
  const items = await getCollection('articles');
  return items
    .filter((entry) => isVisible(entry))
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

const TOOL_STATUS_LABEL: Record<string, string> = {
  active: '運行中',
  maintained: '維護中',
  archived: '已封存',
};

export async function getAllWorks(): Promise<UnifiedWorkItem[]> {
  const [tools, design, photography, articles] = await Promise.all([
    getVisibleTools(),
    getVisibleDesign(),
    getVisiblePhotography(),
    getVisibleArticles(),
  ]);

  const merged: UnifiedWorkItem[] = [
    ...tools.map((entry) => {
      const slug = getEntrySlug(entry);
      return {
        category: 'tools' as const,
        slug,
        href: `/work/tools/${slug}`,
        contentId: `tools/${slug}`,
        title: entry.data.title,
        date: entry.data.date,
        cover: entry.data.cover,
        coverAlt: entry.data.coverAlt || entry.data.title,
        summary: entry.data.summary,
        tags: entry.data.tags,
        featured: entry.data.featured,
        draft: entry.data.draft,
        publishAt: entry.data.publishAt,
        metaBadge: TOOL_STATUS_LABEL[entry.data.status] ?? entry.data.status,
      };
    }),
    ...design.map((entry) => {
      const slug = getEntrySlug(entry);
      return {
        category: 'design' as const,
        slug,
        href: `/work/design/${slug}`,
        contentId: `design/${slug}`,
        title: entry.data.title,
        date: entry.data.date,
        cover: entry.data.cover ?? entry.data.images[0]?.src,
        coverAlt: entry.data.coverAlt || entry.data.title,
        summary: entry.data.summary,
        tags: entry.data.tags,
        featured: entry.data.featured,
        draft: entry.data.draft,
        publishAt: entry.data.publishAt,
        metaBadge: entry.data.purpose || `${entry.data.images.length} 張作品`,
      };
    }),
    ...photography.map((entry) => {
      const slug = getEntrySlug(entry);
      return {
        category: 'photography' as const,
        slug,
        href: `/work/photography/${slug}`,
        contentId: `photography/${slug}`,
        title: entry.data.title,
        date: entry.data.date,
        cover: entry.data.cover ?? entry.data.photos[0]?.src,
        coverAlt: entry.data.coverAlt || entry.data.title,
        summary: entry.data.summary,
        tags: entry.data.tags,
        featured: entry.data.featured,
        draft: entry.data.draft,
        publishAt: entry.data.publishAt,
        metaBadge: `${entry.data.photos.length} 張影像`,
      };
    }),
    ...articles
      .filter((entry) => entry.data.showInWork)
      .map((entry) => {
        const slug = getEntrySlug(entry);
        return {
          category: 'articles' as const,
          slug,
          href: `/articles/${slug}`,
          contentId: `articles/${slug}`,
          title: entry.data.title,
          date: entry.data.date,
          cover: entry.data.cover,
          coverAlt: entry.data.coverAlt || entry.data.title,
          summary: entry.data.summary,
          tags: entry.data.tags,
          featured: entry.data.featured,
          draft: entry.data.draft,
          publishAt: entry.data.publishAt,
          metaBadge: '文章',
        };
      }),
  ];

  return merged.sort(byDateDesc);
}

export async function getFeaturedWorks(): Promise<UnifiedWorkItem[]> {
  const all = await getAllWorks();
  const limit = homeSettings.featuredWorkLimit;

  if (homeSettings.featuredOrder.length > 0) {
    const byKey = new Map(all.map((item) => [`${item.category}/${item.slug}`, item]));
    const ordered: UnifiedWorkItem[] = [];
    for (const ref of homeSettings.featuredOrder) {
      const found = byKey.get(`${ref.category}/${ref.slug}`);
      if (found) ordered.push(found);
    }
    if (ordered.length > 0) return ordered.slice(0, limit);
  }

  const flagged = all.filter((item) => item.featured);
  return (flagged.length > 0 ? flagged : all).slice(0, limit);
}

export function getSeriesGroups(articles: CollectionEntry<'articles'>[]) {
  const map = new Map<string, CollectionEntry<'articles'>[]>();
  for (const article of articles) {
    const name = article.data.series?.name;
    if (!name) continue;
    const list = map.get(name) ?? [];
    list.push(article);
    map.set(name, list);
  }
  for (const list of map.values()) {
    list.sort((a, b) => (a.data.series?.order ?? 1) - (b.data.series?.order ?? 1));
  }
  return map;
}

export function getArticleTagMap(articles: CollectionEntry<'articles'>[]) {
  const map = new Map<string, CollectionEntry<'articles'>[]>();
  for (const article of articles) {
    for (const tag of article.data.tags) {
      const list = map.get(tag) ?? [];
      list.push(article);
      map.set(tag, list);
    }
  }
  return map;
}

export function formatDateZh(date: Date): string {
  return new Intl.DateTimeFormat('zh-TW', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}
