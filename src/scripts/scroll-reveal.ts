let activeObserver: IntersectionObserver | null = null;

function isMotionDisabled(): boolean {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  const scale = getComputedStyle(document.documentElement)
    .getPropertyValue('--motion-scale')
    .trim();
  return scale === '0';
}

function assignGroupStagger() {
  const groups = document.querySelectorAll<HTMLElement>('[data-reveal-group]');
  groups.forEach((group) => {
    const items = group.querySelectorAll<HTMLElement>('[data-reveal]');
    items.forEach((item, index) => {
      if (!item.style.getPropertyValue('--stagger-i')) {
        item.style.setProperty('--stagger-i', String(index));
      }
    });
  });
}

export function initScrollReveal() {
  cleanupScrollReveal();
  assignGroupStagger();

  const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
  if (nodes.length === 0) return;

  if (isMotionDisabled() || !('IntersectionObserver' in window)) {
    nodes.forEach((el) => el.setAttribute('data-reveal', 'visible'));
    return;
  }

  const vh = window.innerHeight || document.documentElement.clientHeight;

  activeObserver = new IntersectionObserver(
    (entries, observer) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.setAttribute('data-reveal', 'visible');
          observer.unobserve(entry.target);
        }
      }
    },
    { rootMargin: '0px 0px -5% 0px', threshold: 0.02 }
  );

  for (const el of nodes) {
    const rect = el.getBoundingClientRect();
    // 首屏可視範圍內直接顯示，跟著整個 <main class="page-main"> 一起滑入，不重複分段進場
    if (rect.top < vh * 0.96 && rect.bottom > 0) {
      el.setAttribute('data-reveal', 'visible');
    } else {
      activeObserver.observe(el);
    }
  }
}

export function cleanupScrollReveal() {
  activeObserver?.disconnect();
  activeObserver = null;
}
