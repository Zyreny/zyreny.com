import { visit } from 'unist-util-visit';

const ALERT_LABELS: Record<string, string> = {
  note: '筆記',
  tip: '小技巧',
  important: '重點',
  warning: '注意',
  caution: '警告',
};

const ALERT_RE = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:[ \t]+([^\n]+))?(?:\n|$)/i;

interface MdNode {
  type: string;
  value?: string;
  children?: MdNode[];
  data?: Record<string, unknown>;
}

export function remarkAlerts() {
  return (tree: MdNode) => {
    visit(tree, 'blockquote', (node: MdNode) => {
      const firstChild = node.children?.[0];
      if (!firstChild || firstChild.type !== 'paragraph' || !firstChild.children?.length) {
        return;
      }

      const firstText = firstChild.children[0];
      if (!firstText || firstText.type !== 'text' || typeof firstText.value !== 'string') {
        return;
      }

      const match = firstText.value.match(ALERT_RE);
      if (!match) return;

      const kind = match[1].toLowerCase();
      const customTitle = match[2]?.trim();
      const title = customTitle || ALERT_LABELS[kind] || kind.toUpperCase();

      // Remove the marker line from the first text node
      const remaining = firstText.value.slice(match[0].length);
      if (remaining.length > 0) {
        firstText.value = remaining;
      } else {
        firstChild.children.shift();
        // If a soft break immediately follows, remove it too
        if (firstChild.children[0]?.type === 'break') {
          firstChild.children.shift();
        }
        if (firstChild.children.length === 0) {
          node.children!.shift();
        }
      }

      node.data = {
        hName: 'aside',
        hProperties: {
          className: ['callout', `callout-${kind}`],
          'data-callout': kind,
        },
      };

      const titleNode: MdNode = {
        type: 'paragraph',
        data: {
          hName: 'p',
          hProperties: { className: ['callout-title'] },
        },
        children: [{ type: 'text', value: title }],
      };

      node.children = [titleNode, ...(node.children ?? [])];
    });
  };
}
