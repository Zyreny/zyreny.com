import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Sveltia CMS 儲存空白選填欄位時可能輸出空字串或 null，
 * 統一轉為 undefined 再交由 Zod 驗證。
 */
const emptyToUndefined = (val: unknown) =>
  val === '' || val === null ? undefined : val;

const optionalString = z.preprocess(emptyToUndefined, z.string().optional());
const optionalUrl = z.preprocess(emptyToUndefined, z.url().optional());
const optionalDate = z.preprocess(emptyToUndefined, z.coerce.date().optional());

const baseEntrySchema = z.object({
  title: z.string().min(1),
  slug: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .optional()
  ),
  date: z.coerce.date(),
  cover: optionalString,
  coverAlt: z.string().default(''),
  summary: z.string().default(''),
  tags: z.array(z.string()).default([]),
  featured: z.boolean().default(false),
  draft: z.boolean().default(false),
  publishAt: optionalDate,
  ogImage: optionalString,
  lang: z.enum(['zh-TW', 'en']).default('zh-TW'),
});

const tools = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/tools' }),
  schema: baseEntrySchema.extend({
    stack: z.array(z.string()).default([]),
    status: z.enum(['active', 'maintained', 'archived']).default('active'),
    url: optionalUrl,
    repo: optionalUrl,
  }),
});

const design = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/design' }),
  schema: baseEntrySchema.extend({
    images: z
      .array(
        z.object({
          src: z.string().min(1),
          alt: z.string().default(''),
          caption: optionalString,
        })
      )
      .default([]),
    purpose: optionalString,
    client: optionalString,
    software: z.array(z.string()).default([]),
  }),
});

const photography = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/photography' }),
  schema: baseEntrySchema.extend({
    photos: z
      .array(
        z.object({
          src: z.string().min(1),
          alt: z.string().default(''),
          caption: optionalString,
        })
      )
      .default([]),
    location: optionalString,
    gear: optionalString,
  }),
});

const articles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articles' }),
  schema: baseEntrySchema.extend({
    category: z
      .enum(['report', 'opinion', 'art', 'tech', 'essay'])
      .default('essay'),
    updated: optionalDate,
    series: z.preprocess(
      (val) => {
        if (!val || typeof val !== 'object') return undefined;
        const obj = val as Record<string, unknown>;
        if (!obj.name || String(obj.name).trim() === '') return undefined;
        return obj;
      },
      z
        .object({
          name: z.string().min(1),
          order: z.coerce.number().int().positive().default(1),
        })
        .optional()
    ),
    showInWork: z.boolean().default(false),
    attachments: z
      .array(
        z.object({
          title: z.string().min(1),
          file: z.string().min(1),
          description: optionalString,
        })
      )
      .default([]),
    newsletter: z.boolean().default(false),
  }),
});

export const collections = {
  tools,
  design,
  photography,
  articles,
};
