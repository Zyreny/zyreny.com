import { visit } from 'unist-util-visit';
import { buildResponsiveImageProps } from '../image.ts';

interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

export function rehypeFigure() {
  return (tree: HastNode) => {
    visit(tree, 'element', (node: HastNode, index: number | undefined, parent: HastNode | undefined) => {
      if (
        index === undefined ||
        !parent?.children ||
        node.tagName !== 'p' ||
        !node.children
      ) {
        return;
      }

      // Match paragraphs containing only a single <img> (ignoring whitespace text nodes)
      const meaningful = node.children.filter(
        (c) => !(c.type === 'text' && (!c.value || c.value.trim() === ''))
      );
      if (meaningful.length !== 1 || meaningful[0].tagName !== 'img') {
        return;
      }

      const img = meaningful[0];
      const src = String(img.properties?.src || '');
      if (!src) return;

      const alt = String(img.properties?.alt || '');
      const title = String(img.properties?.title || '');
      const caption = title || alt;

      const responsive = buildResponsiveImageProps(src, {
        widths: [480, 960, 1600],
        sizes: '(max-width: 768px) 100vw, 760px',
      });

      const imgNode: HastNode = {
        type: 'element',
        tagName: 'img',
        properties: {
          src: responsive.src,
          ...(responsive.srcset ? { srcSet: responsive.srcset, sizes: responsive.sizes } : {}),
          alt,
          loading: 'lazy',
          decoding: 'async',
        },
        children: [],
      };

      const linkNode: HastNode = {
        type: 'element',
        tagName: 'a',
        properties: {
          href: responsive.zoomSrc,
          className: ['prose-zoom-trigger'],
          'data-pswp-src': responsive.zoomSrc,
          'data-pswp-caption': caption,
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        children: [imgNode],
      };

      const figureChildren: HastNode[] = [linkNode];
      if (caption) {
        figureChildren.push({
          type: 'element',
          tagName: 'figcaption',
          properties: {},
          children: [{ type: 'text', value: caption }],
        });
      }

      parent.children[index] = {
        type: 'element',
        tagName: 'figure',
        properties: { className: ['prose-figure'] },
        children: figureChildren,
      };
    });
  };
}
