/**
 * 將網站文章轉換成適合直接複製貼上到 Substack 編輯器的 HTML 片段：
 * - 自動加上原文出處導言
 * - 將站內相對網址轉為 https://zyreny.com 絕對網址
 */
export function buildSubstackHeaderNote(canonicalUrl: string, summary?: string): string {
  const parts: string[] = [];
  if (summary) {
    parts.push(`<p><em>${escapeHtml(summary)}</em></p>`);
  }
  parts.push(
    `<p>原文發佈於 <a href="${escapeHtml(canonicalUrl)}">zyreny.com</a>，歡迎至網站閱讀完整互動排版與註腳。</p><hr />`
  );
  return parts.join('\n');
}

export function buildSubstackFooterNote(canonicalUrl: string): string {
  return `<hr /><p>閱讀網站完整版與留言互動：<a href="${escapeHtml(canonicalUrl)}">${escapeHtml(canonicalUrl)}</a></p>`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
