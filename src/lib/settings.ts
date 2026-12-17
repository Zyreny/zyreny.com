import { z } from 'astro/zod';
import profileRaw from '../content/settings/profile.json';
import experienceRaw from '../content/settings/experience.json';
import socialRaw from '../content/settings/social.json';
import homeRaw from '../content/settings/home.json';
import themeRaw from '../content/settings/theme.json';
import siteRaw from '../content/settings/site.json';

const emptyToUndefined = (val: unknown) =>
  val === '' || val === null ? undefined : val;

const optionalString = z.preprocess(emptyToUndefined, z.string().optional());
const optionalUrl = z.preprocess(emptyToUndefined, z.url().optional());

export const profileSchema = z.object({
  name: z.string().min(1),
  tagline: z.string().default(''),
  location: z.string().default(''),
  avatar: optionalString,
  shortBio: z.string().default(''),
  longBio: z.string().default(''),
  interests: z.array(z.string()).default([]),
  focusAreas: z.array(z.string()).default([]),
});

export const experienceSchema = z.object({
  items: z
    .array(
      z.object({
        type: z.enum(['education', 'award', 'competition', 'activity', 'other']).default('other'),
        title: z.string().min(1),
        org: z.string().default(''),
        period: z.string().default(''),
        summary: optionalString,
        url: optionalUrl,
      })
    )
    .default([]),
});

export const socialSchema = z.object({
  email: z.preprocess(emptyToUndefined, z.email().optional()),
  contactHeading: z.string().default('保持聯繫'),
  contactNote: z.string().default(''),
  substackUrl: optionalUrl,
  links: z
    .array(
      z.object({
        platform: z.string().min(1),
        label: z.string().min(1),
        url: z.string().min(1),
        visible: z.boolean().default(true),
      })
    )
    .default([]),
});

export const homeSchema = z.object({
  heroEyebrow: z.string().default(''),
  heroHeading: z.string().default('Zyreny'),
  marqueeRow1: z.array(z.string()).default([]),
  marqueeRow2: z.array(z.string()).default([]),
  disciplines: z
    .object({
      tools: optionalString,
      design: optionalString,
      photography: optionalString,
      articles: optionalString,
    })
    .default({}),
  featuredWorkLimit: z.coerce.number().int().positive().default(6),
  latestArticleLimit: z.coerce.number().int().positive().default(4),
  featuredOrder: z
    .array(
      z.object({
        category: z.enum(['tools', 'design', 'photography', 'articles']),
        slug: z.string().min(1),
      })
    )
    .default([]),
});

const colorPaletteSchema = z.object({
  accent: z.string().default('#2885e2'),
  accentHover: z.string().default('#1d6fc2'),
  bg: z.string(),
  surface: z.string(),
  text: z.string(),
  textMuted: z.string(),
  border: z.string(),
});

export const themeSchema = z.object({
  colors: z.object({
    light: colorPaletteSchema,
    dark: colorPaletteSchema,
  }),
  typography: z.object({
    sansFamily: z.string().default('system-ui, -apple-system, "PingFang TC", "Microsoft JhengHei", sans-serif'),
    serifFamily: z.string().default('"Noto Serif TC", Georgia, serif'),
    monoFamily: z.string().default('ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'),
    baseFontSizePx: z.coerce.number().min(14).max(20).default(16),
    headingScale: z.coerce.number().min(1.1).max(1.5).default(1.25),
    customFonts: z
      .array(
        z.object({
          name: z.string().min(1),
          fileUrl: z.string().min(1),
          weight: z.string().default('400'),
          style: z.enum(['normal', 'italic']).default('normal'),
        })
      )
      .default([]),
  }),
  layout: z.object({
    radiusSm: z.string().default('6px'),
    radiusMd: z.string().default('12px'),
    radiusLg: z.string().default('20px'),
    maxWidth: z.string().default('1120px'),
  }),
  motion: z.object({
    level: z.enum(['subtle', 'normal', 'reduced']).default('normal'),
  }),
});

export const siteSchema = z.object({
  title: z.string().min(1),
  description: z.string().default(''),
  author: z.string().default('Zyreny'),
  defaultOgImage: optionalString,
  viewDedupeHours: z.coerce.number().min(1).max(168).default(6),
  analyticsToken: optionalString,
  copyright: z.string().default('© Zyreny'),
});

export type ProfileSettings = z.infer<typeof profileSchema>;
export type ExperienceSettings = z.infer<typeof experienceSchema>;
export type SocialSettings = z.infer<typeof socialSchema>;
export type HomeSettings = z.infer<typeof homeSchema>;
export type ThemeSettings = z.infer<typeof themeSchema>;
export type SiteSettings = z.infer<typeof siteSchema>;

export const profileSettings: ProfileSettings = profileSchema.parse(profileRaw);
export const experienceSettings: ExperienceSettings = experienceSchema.parse(experienceRaw);
export const socialSettings: SocialSettings = socialSchema.parse(socialRaw);
export const homeSettings: HomeSettings = homeSchema.parse(homeRaw);
export const themeSettings: ThemeSettings = themeSchema.parse(themeRaw);
export const siteSettings: SiteSettings = siteSchema.parse(siteRaw);
