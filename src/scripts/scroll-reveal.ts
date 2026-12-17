let activeObserver: IntersectionObserver | null = null;

function isMotionDisabled(): boolean {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  const scale = getComputedStyle(document.documentElement)
    .getPropertyValue('--motion-scale')
    .trim();
  return scale === '0';
}

export function initScrollReveal() {
  activeObserver?.disconnect();
  activeObserver = null;

  const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
  if (nodes.length === 0) return;

  if (isMotionDisabled() || !('IntersectionObserver' in window)) {
    nodes.forEach((el) => el.setAttribute('data-reveal', 'visible'));
    return;
  }

  activeObserver = new IntersectionObserver(
    (entries, observer) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.setAttribute('data-reveal', 'visible');
          observer.unobserve(entry.target);
        }
      }
    },
    { rootMargin: '0px 0px -6% 0px', threshold: 0.04 }
  );

  for (const el of nodes) {
    activeObserver.observe(el);
  }
}

export function cleanupScrollReveal() {
  activeObserver?.disconnect();
  activeObserver = null;
}
