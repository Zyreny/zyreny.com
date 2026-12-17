import { visit } from 'unist-util-visit';

interface MdNode {
  type: string;
  value?: string;
  url?: string;
  children?: MdNode[];
  data?: Record<string, unknown>;
}

const YOUTUBE_DIRECTIVE_RE = /^::youtube\[([^\]]+)\](?:\{([^}]*)\})?$/;
const EMBED_DIRECTIVE_RE = /^::embed\[([^\]]+)\](?:\{([^}]*)\})?$/;

function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    if (url.hostname === 'youtu.be') {
      return url.pathname.slice(1).split('/')[0] || null;
    }
    if (url.hostname.includes('youtube.com')) {
      const v = url.searchParams.get('v');
      if (v) return v;
      const parts = url.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'embed' || parts[0] === 'shorts') && parts[1]) {
        return parts[1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

function parseAttrs(raw?: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  if (!raw) return attrs;
  const re = /([a-zA-Z0-9_-]+)=["']([^"']*)["']/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw)) !== null) {
    attrs[m[1]] = m[2];
  }
  return attrs;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getParagraphPlainText(node: MdNode): string | null {
  if (!node.children || node.children.length === 0) return null;
  // Support remark-gfm autolink inside ::youtube[https://...] or ::embed[https://...]
  let text = '';
  for (const child of node.children) {
    if (child.type === 'text' && typeof child.value === 'string') {
      text += child.value;
    } else if (child.type === 'link' && typeof child.url === 'string') {
      text += child.url;
    } else {
      return null;
    }
  }
  return text.trim();
}

export function remarkEmbeds() {
  return (tree: MdNode) => {
    visit(tree, 'paragraph', (node: MdNode, index: number | undefined, parent: MdNode | undefined) => {
      if (index === undefined || !parent?.children) return;
      const raw = getParagraphPlainText(node);
      if (!raw) return;

      const ytMatch = raw.match(YOUTUBE_DIRECTIVE_RE);
      if (ytMatch) {
        const videoId = extractYouTubeId(ytMatch[1]);
        if (!videoId) return;
        const attrs = parseAttrs(ytMatch[2]);
        const title = escapeHtml(attrs.title || 'YouTube 影片');
        const safeId = escapeHtml(videoId);
        parent.children[index] = {
          type: 'html',
          value: `<figure class="embed-video"><div class="embed-video-frame"><iframe src="https://www.youtube-nocookie.com/embed/${safeId}" title="${title}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>${attrs.title ? `<figcaption>${title}</figcaption>` : ''}</figure>`,
        };
        return;
      }

      const embedMatch = raw.match(EMBED_DIRECTIVE_RE);
      if (embedMatch) {
        const rawUrl = embedMatch[1].trim();
        let parsed: URL;
        try {
          parsed = new URL(rawUrl);
          if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return;
        } catch {
          return;
        }
        const attrs = parseAttrs(embedMatch[2]);
        const host = parsed.hostname.replace(/^www\./, '');
        const label = escapeHtml(attrs.title || rawUrl);
        const safeUrl = escapeHtml(parsed.toString());
        parent.children[index] = {
          type: 'html',
          value: `<a class="embed-card" href="${safeUrl}" target="_blank" rel="noopener noreferrer"><span class="embed-card-host">${escapeHtml(host)}</span><span class="embed-card-title">${label}</span><span class="embed-card-arrow" aria-hidden="true">↗</span></a>`,
        };
      }
    });
  };
}
