let cleanupFns: Array<() => void> = [];

function isMotionAllowedForParallax(): boolean {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if (window.matchMedia('(max-width: 768px)').matches) return false;
  const scale = Number(
    getComputedStyle(document.documentElement).getPropertyValue('--motion-scale').trim() || '1'
  );
  return scale > 0;
}

export async function initParallax() {
  cleanupParallax();
  const targets = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]'));
  if (targets.length === 0 || !isMotionAllowedForParallax()) return;

  const scale = Number(
    getComputedStyle(document.documentElement).getPropertyValue('--motion-scale').trim() || '1'
  );

  const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
    import('gsap'),
    import('gsap/ScrollTrigger'),
  ]);

  gsap.registerPlugin(ScrollTrigger);

  const ctx = gsap.context(() => {
    for (const el of targets) {
      const amount = Number(el.dataset.parallax || '28') * scale;
      gsap.fromTo(
        el,
        { y: -amount * 0.35 },
        {
          y: amount,
          ease: 'none',
          scrollTrigger: {
            trigger: el,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.6,
          },
        }
      );
    }
  });

  cleanupFns.push(() => {
    ctx.revert();
    ScrollTrigger.getAll().forEach((st) => st.kill());
  });
}

export function cleanupParallax() {
  for (const fn of cleanupFns) fn();
  cleanupFns = [];
}
