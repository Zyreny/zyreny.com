/**
 * 估算中英文混合文章的閱讀時間（分鐘）。
 * 中文（CJK）以每分鐘 350 字計算，英文與數字以每分鐘 200 詞計算。
 */
export function estimateReadingTime(markdown: string): {
  minutes: number;
  cjkCount: number;
  wordCount: number;
} {
  const stripped = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*_~\-|]/g, ' ');

  const cjkMatches = stripped.match(/[\u4E00-\u9FFF\u3400-\u4DBF\uF900-\uFAFF]/g);
  const cjkCount = cjkMatches ? cjkMatches.length : 0;

  const nonCjk = stripped.replace(/[\u4E00-\u9FFF\u3400-\u4DBF\uF900-\uFAFF]/g, ' ');
  const latinMatches = nonCjk.match(/[A-Za-z0-9]+/g);
  const wordCount = latinMatches ? latinMatches.length : 0;

  const rawMinutes = cjkCount / 350 + wordCount / 200;
  const minutes = Math.max(1, Math.ceil(rawMinutes));

  return { minutes, cjkCount, wordCount };
}
