let cleanups: Array<() => void> = [];

function getMotionScale(): number {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 0;
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue('--motion-scale')
    .trim();
  const parsed = Number(raw || '1');
  return Number.isNaN(parsed) ? 1 : parsed;
}

function initHeaderScroll() {
  const header = document.querySelector<HTMLElement>('header.site-header');
  if (!header) return;

  const update = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 24);
  };
  update();
  window.addEventListener('scroll', update, { passive: true });
  cleanups.push(() => window.removeEventListener('scroll', update));
}

function initSpotlights() {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const cards = document.querySelectorAll<HTMLElement>('[data-spotlight]');
  cards.forEach((card) => {
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        card.style.setProperty('--my', `${e.clientY - rect.top}px`);
      });
    };
    card.addEventListener('pointermove', onMove, { passive: true });
    cleanups.push(() => {
      if (raf) cancelAnimationFrame(raf);
      card.removeEventListener('pointermove', onMove);
    });
  });
}

function initMagnetic() {
  const scale = getMotionScale();
  if (scale <= 0 || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    return;
  }

  const maxShift = 5 * scale;
  const targets = document.querySelectorAll<HTMLElement>('[data-magnetic]');
  targets.forEach((el) => {
    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
      const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
      el.style.transform = `translate3d(${(dx * maxShift).toFixed(2)}px, ${(dy * maxShift).toFixed(2)}px, 0)`;
    };
    const onLeave = () => {
      el.style.transform = '';
    };
    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', onLeave);
    cleanups.push(() => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      el.style.transform = '';
    });
  });
}

function initTocSpy() {
  const toc = document.querySelector<HTMLElement>('[data-toc]');
  if (!toc || !('IntersectionObserver' in window)) return;

  const links = Array.from(toc.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'));
  if (links.length === 0) return;

  const headingById = new Map<string, HTMLAnchorElement>();
  const headings: HTMLElement[] = [];

  for (const link of links) {
    const id = decodeURIComponent(link.getAttribute('href')?.slice(1) || '');
    const heading = id ? document.getElementById(id) : null;
    if (heading) {
      headingById.set(id, link);
      headings.push(heading);
    }
  }
  if (headings.length === 0) return;

  const setActive = (id: string) => {
    links.forEach((l) => l.classList.remove('is-active'));
    headingById.get(id)?.classList.add('is-active');
  };

  setActive(headings[0].id);

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          setActive(entry.target.id);
        }
      }
    },
    { rootMargin: '-96px 0px -65% 0px', threshold: 0 }
  );

  headings.forEach((h) => observer.observe(h));
  cleanups.push(() => observer.disconnect());
}

function initCodeCopyButtons() {
  const pres = document.querySelectorAll<HTMLPreElement>('.prose pre');
  pres.forEach((pre) => {
    if (pre.dataset.copyReady === 'true') return;
    pre.dataset.copyReady = 'true';

    const wrap = document.createElement('div');
    wrap.className = 'prose-code-wrap';
    pre.parentNode?.insertBefore(wrap, pre);
    wrap.appendChild(pre);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'code-copy-btn';
    btn.textContent = '複製';
    btn.setAttribute('aria-label', '複製程式碼');

    let timer: number | undefined;
    btn.addEventListener('click', async () => {
      const code = pre.querySelector('code')?.innerText ?? pre.innerText;
      try {
        await navigator.clipboard.writeText(code);
        btn.textContent = '已複製 ✓';
        btn.classList.add('is-copied');
      } catch {
        btn.textContent = '複製失敗';
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        btn.textContent = '複製';
        btn.classList.remove('is-copied');
      }, 1800);
    });

    wrap.appendChild(btn);
  });
}

function initCopyEmailButtons() {
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-copy-email]');
  buttons.forEach((btn) => {
    let timer: number | undefined;
    const onClick = async () => {
      const email = btn.dataset.copyEmail;
      if (!email) return;
      const label = btn.querySelector<HTMLElement>('[data-copy-email-label]') || btn;
      const original = label.textContent || '複製 Email';
      try {
        await navigator.clipboard.writeText(email);
        label.textContent = '已複製 Email ✓';
      } catch {
        label.textContent = email;
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        label.textContent = original;
      }, 2000);
    };
    btn.addEventListener('click', onClick);
    cleanups.push(() => {
      window.clearTimeout(timer);
      btn.removeEventListener('click', onClick);
    });
  });
}

export function initInteractions() {
  cleanupInteractions();
  initHeaderScroll();
  initSpotlights();
  initMagnetic();
  initTocSpy();
  initCodeCopyButtons();
  initCopyEmailButtons();
}

export function cleanupInteractions() {
  for (const fn of cleanups) fn();
  cleanups = [];
}
