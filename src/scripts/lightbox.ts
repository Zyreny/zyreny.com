import 'photoswipe/style.css';

interface SlideItem {
  src: string;
  width: number;
  height: number;
  caption: string;
  exif: string;
  element: HTMLAnchorElement;
}

let activeCleanup: Array<() => void> = [];

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function collectSlides(root: ParentNode, selector: string): SlideItem[] {
  const anchors = Array.from(root.querySelectorAll<HTMLAnchorElement>(selector));
  return anchors.map((el) => {
    const img = el.querySelector('img');
    const naturalW = img?.naturalWidth || 0;
    const naturalH = img?.naturalHeight || 0;
    const width = Number(el.dataset.pswpWidth) || naturalW || 1600;
    const height = Number(el.dataset.pswpHeight) || naturalH || 1067;
    return {
      src: el.dataset.pswpSrc || el.href,
      width,
      height,
      caption: el.dataset.pswpCaption || img?.alt || '',
      exif: el.dataset.pswpExif || '',
      element: el,
    };
  });
}

async function openLightbox(slides: SlideItem[], index: number, syncHash: boolean) {
  const { default: PhotoSwipe } = await import('photoswipe');
  const pswp = new PhotoSwipe({
    dataSource: slides.map((s) => ({
      src: s.src,
      width: s.width,
      height: s.height,
      alt: s.caption,
    })),
    index,
    bgOpacity: 0.92,
    padding: { top: 40, bottom: 72, left: 24, right: 24 },
  });

  pswp.on('uiRegister', () => {
    pswp.ui?.registerElement({
      name: 'custom-caption',
      order: 9,
      isButton: false,
      appendTo: 'root',
      onInit: (el) => {
        el.style.position = 'absolute';
        el.style.left = '50%';
        el.style.bottom = '16px';
        el.style.transform = 'translateX(-50%)';
        el.style.maxWidth = 'min(760px, calc(100vw - 32px))';
        el.style.padding = '8px 14px';
        el.style.borderRadius = '999px';
        el.style.background = 'rgba(12, 14, 18, 0.78)';
        el.style.color = '#f3f4f6';
        el.style.fontSize = '13px';
        el.style.textAlign = 'center';
        el.style.backdropFilter = 'blur(8px)';

        const update = () => {
          const cur = slides[pswp.currIndex];
          if (!cur || (!cur.caption && !cur.exif)) {
            el.style.display = 'none';
            return;
          }
          el.style.display = 'block';
          const parts: string[] = [];
          if (cur.caption) parts.push(`<span>${escapeHtml(cur.caption)}</span>`);
          if (cur.exif) {
            parts.push(
              `<span style="opacity:0.75;font-family:ui-monospace,monospace;font-size:12px;">${escapeHtml(cur.exif)}</span>`
            );
          }
          el.innerHTML = parts.join(' &nbsp;·&nbsp; ');
        };

        pswp.on('change', update);
        update();
      },
    });
  });

  if (syncHash) {
    pswp.on('change', () => {
      const targetHash = `#${pswp.currIndex + 1}`;
      if (window.location.hash !== targetHash) {
        history.replaceState(null, '', targetHash);
      }
    });
    pswp.on('close', () => {
      if (/^#\d+$/.test(window.location.hash)) {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    });
  }

  pswp.init();
}

export function initLightbox() {
  cleanupLightbox();

  // 1. 攝影／設計圖集（支援 #3 錨點直接開啟第 3 張）
  const galleries = Array.from(document.querySelectorAll<HTMLElement>('[data-pswp-gallery]'));
  galleries.forEach((gallery, galleryIdx) => {
    const slides = collectSlides(gallery, 'a[data-pswp-src]');
    if (slides.length === 0) return;

    slides.forEach((slide, idx) => {
      const onClick = (e: MouseEvent) => {
        e.preventDefault();
        openLightbox(slides, idx, galleryIdx === 0);
      };
      slide.element.addEventListener('click', onClick);
      activeCleanup.push(() => slide.element.removeEventListener('click', onClick));
    });

    // 若網址包含 #N 錨點（例如 #3），自動開啟對應照片
    if (galleryIdx === 0) {
      const hashMatch = window.location.hash.match(/^#(\d+)$/);
      if (hashMatch) {
        const targetIdx = Number(hashMatch[1]) - 1;
        if (targetIdx >= 0 && targetIdx < slides.length) {
          openLightbox(slides, targetIdx, true);
        }
      }
    }
  });

  // 2. 文章內文圖片放大
  const proseContainers = Array.from(document.querySelectorAll<HTMLElement>('.prose'));
  proseContainers.forEach((prose) => {
    const slides = collectSlides(prose, 'a.prose-zoom-trigger');
    if (slides.length === 0) return;
    slides.forEach((slide, idx) => {
      const onClick = (e: MouseEvent) => {
        e.preventDefault();
        openLightbox(slides, idx, false);
      };
      slide.element.addEventListener('click', onClick);
      activeCleanup.push(() => slide.element.removeEventListener('click', onClick));
    });
  });
}

export function cleanupLightbox() {
  for (const fn of activeCleanup) fn();
  activeCleanup = [];
}
