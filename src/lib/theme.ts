import { themeSettings, type ThemeSettings } from './settings';

function inferFontFormat(url: string): string {
  const lower = url.toLowerCase();
  if (lower.endsWith('.woff2')) return 'woff2';
  if (lower.endsWith('.woff')) return 'woff';
  if (lower.endsWith('.otf')) return 'opentype';
  return 'truetype';
}

function getMotionScale(level: ThemeSettings['motion']['level']): number {
  if (level === 'reduced') return 0;
  if (level === 'subtle') return 0.55;
  return 1;
}

/**
 * 將後台管理的 theme.json 轉換成建置期內嵌 CSS（零執行時期負擔）。
 */
export function buildThemeCss(theme: ThemeSettings = themeSettings): string {
  const { colors, typography, layout, motion } = theme;
  const motionScale = getMotionScale(motion.level);

  const fontFaces = typography.customFonts
    .map(
      (font) => `@font-face {
  font-family: ${JSON.stringify(font.name)};
  src: url(${JSON.stringify(font.fileUrl)}) format(${JSON.stringify(inferFontFormat(font.fileUrl))});
  font-weight: ${font.weight};
  font-style: ${font.style};
  font-display: swap;
}`
    )
    .join('\n');

  const lightVars = `
  --color-accent: ${colors.light.accent};
  --color-accent-hover: ${colors.light.accentHover};
  --color-bg: ${colors.light.bg};
  --color-surface: ${colors.light.surface};
  --color-text: ${colors.light.text};
  --color-text-muted: ${colors.light.textMuted};
  --color-border: ${colors.light.border};`;

  const darkVars = `
  --color-accent: ${colors.dark.accent};
  --color-accent-hover: ${colors.dark.accentHover};
  --color-bg: ${colors.dark.bg};
  --color-surface: ${colors.dark.surface};
  --color-text: ${colors.dark.text};
  --color-text-muted: ${colors.dark.textMuted};
  --color-border: ${colors.dark.border};`;

  return `${fontFaces}
:root {${lightVars}
  --font-sans: ${typography.sansFamily};
  --font-serif: ${typography.serifFamily};
  --font-mono: ${typography.monoFamily};
  --font-size-base: ${typography.baseFontSizePx}px;
  --heading-scale: ${typography.headingScale};
  --radius-sm: ${layout.radiusSm};
  --radius-md: ${layout.radiusMd};
  --radius-lg: ${layout.radiusLg};
  --max-width: ${layout.maxWidth};
  --motion-scale: ${motionScale};
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {${darkVars}
  }
}
:root[data-theme="dark"] {${darkVars}
}`;
}
