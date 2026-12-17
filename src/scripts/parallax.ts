let cleanupFns: Array<() => void> = [];

function getMotionScale(): number {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 0;
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue('--motion-scale')
    .trim();
  const parsed = Number(raw || '1');
  return Number.isNaN(parsed) ? 1 : parsed;
}

export async function initParallax() {
  cleanupParallax();

  const scale = getMotionScale();
  const parallaxEls = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]'));
  const frameImgs = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax-img]'));
  const heroStage = document.querySelector<HTMLElement>('[data-hero-stage]');
  const marquees = Array.from(document.querySelectorAll<HTMLElement>('[data-scroll-marquee]'));
  const staggerGrids = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax-stagger-grid]'));
  const scrollScales = Array.from(document.querySelectorAll<HTMLElement>('[data-scroll-scale]'));
  const scrollHeadings = Array.from(document.querySelectorAll<HTMLElement>('[data-scroll-heading]'));
  const timelineTrack = document.querySelector<HTMLElement>('[data-timeline-track]');

  const hasTargets =
    parallaxEls.length > 0 ||
    frameImgs.length > 0 ||
    Boolean(heroStage) ||
    marquees.length > 0 ||
    staggerGrids.length > 0 ||
    scrollScales.length > 0 ||
    scrollHeadings.length > 0 ||
    Boolean(timelineTrack);

  if (!hasTargets || scale <= 0) {
    if (timelineTrack) {
      timelineTrack
        .querySelectorAll('.timeline-item')
        .forEach((item) => item.classList.add('is-active'));
    }
    return;
  }

  const isMobile = window.matchMedia('(max-width: 768px)').matches;
  const isWide = window.matchMedia('(min-width: 860px)').matches;

  const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
    import('gsap'),
    import('gsap/ScrollTrigger'),
  ]);

  gsap.registerPlugin(ScrollTrigger);

  let rafRefresh = 0;

  const ctx = gsap.context(() => {
    // 1. 通用多軸景深視差（桌機）
    if (!isMobile) {
      for (const el of parallaxEls) {
        const amountY = Number(el.dataset.parallax || '32') * scale;
        const amountX = Number(el.dataset.parallaxX || '0') * scale;
        gsap.fromTo(
          el,
          { y: -amountY * 0.45, x: 0 },
          {
            y: amountY,
            x: amountX,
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

      // 2. 首頁 Hero 多層次景深視差
      if (heroStage) {
        const heroGrid = heroStage.querySelector<HTMLElement>('[data-hero-grid]');
        const heroOrbSecondary = heroStage.querySelector<HTMLElement>('[data-hero-orb-secondary]');
        const titleLayer = heroStage.querySelector<HTMLElement>('[data-hero-layer="title"]');
        const bioLayer = heroStage.querySelector<HTMLElement>('[data-hero-layer="bio"]');
        const actionsLayer = heroStage.querySelector<HTMLElement>('[data-hero-layer="actions"]');
        const scrollCue = heroStage.querySelector<HTMLElement>('[data-hero-scroll-cue]');

        const heroTrigger = {
          trigger: heroStage,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.55,
        };

        if (heroGrid) {
          gsap.to(heroGrid, {
            y: 85 * scale,
            scale: 1 + 0.05 * scale,
            ease: 'none',
            scrollTrigger: heroTrigger,
          });
        }
        if (heroOrbSecondary) {
          gsap.fromTo(
            heroOrbSecondary,
            { y: 30 * scale, rotation: 0 },
            {
              y: -90 * scale,
              rotation: 8 * scale,
              ease: 'none',
              scrollTrigger: heroTrigger,
            }
          );
        }
        if (titleLayer) {
          gsap.to(titleLayer, {
            y: -54 * scale,
            opacity: 0.18,
            ease: 'none',
            scrollTrigger: heroTrigger,
          });
        }
        if (bioLayer) {
          gsap.to(bioLayer, {
            y: -30 * scale,
            opacity: 0.25,
            ease: 'none',
            scrollTrigger: heroTrigger,
          });
        }
        if (actionsLayer) {
          gsap.to(actionsLayer, {
            y: -16 * scale,
            opacity: 0.35,
            ease: 'none',
            scrollTrigger: heroTrigger,
          });
        }
        if (scrollCue) {
          gsap.to(scrollCue, {
            y: 24 * scale,
            opacity: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: heroStage,
              start: 'top top',
              end: '40% top',
              scrub: 0.4,
            },
          });
        }
      }
    }

    // 3. 捲動驅動雙向動態文字帶（靜止不動，完全隨捲動橫移）
    for (const marquee of marquees) {
      const shift = (isMobile ? 8 : 14) * scale;
      const leftRow = marquee.querySelector<HTMLElement>('[data-marquee-row="left"]');
      const rightRow = marquee.querySelector<HTMLElement>('[data-marquee-row="right"]');
      const triggerCfg = {
        trigger: marquee,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 0.7,
      };

      if (leftRow) {
        gsap.fromTo(
          leftRow,
          { xPercent: 0 },
          { xPercent: -shift, ease: 'none', scrollTrigger: triggerCfg }
        );
      }
      if (rightRow) {
        gsap.fromTo(
          rightRow,
          { xPercent: -shift },
          { xPercent: 0, ease: 'none', scrollTrigger: triggerCfg }
        );
      }
    }

    // 4. 明顯且流暢的框內影像視差（作品卡片、封面與攝影畫廊）
    for (const img of frameImgs) {
      const frame = img.closest<HTMLElement>('[data-parallax-frame]');
      if (!frame) continue;
      const imgScale = isMobile ? 1.08 : 1.18;
      const travel = (isMobile ? 4 : 10) * scale;
      gsap.set(img, { scale: imgScale });
      gsap.fromTo(
        img,
        { yPercent: -travel },
        {
          yPercent: travel,
          ease: 'none',
          scrollTrigger: {
            trigger: frame,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.45,
          },
        }
      );
    }

    // 5. 雙欄交錯視差（桌機 2 欄作品／攝影網格右欄反向位移）
    if (isWide) {
      for (const grid of staggerGrids) {
        const pairedCards = Array.from(
          grid.querySelectorAll<HTMLElement>(':scope > :not(.is-hero):not(.is-span-full)')
        );
        pairedCards.forEach((card, idx) => {
          if (idx % 2 === 1) {
            gsap.fromTo(
              card,
              { y: 34 * scale },
              {
                y: -22 * scale,
                ease: 'none',
                scrollTrigger: {
                  trigger: card,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: 0.6,
                },
              }
            );
          }
        });
      }
    }

    // 6. 捲動縮放與上浮聚焦（焦點作品卡、封面、寬幅攝影、聯絡卡）
    if (!isMobile) {
      for (const el of scrollScales) {
        gsap.fromTo(
          el,
          { scale: 0.94, y: 34 * scale, opacity: 0.45 },
          {
            scale: 1,
            y: 0,
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: el,
              start: 'top 95%',
              end: 'top 52%',
              scrub: 0.45,
            },
          }
        );
      }

      // 7. 區塊標題微橫移滑入
      for (const header of scrollHeadings) {
        const titleGroup = header.querySelector<HTMLElement>('.section-title-group');
        if (!titleGroup) continue;
        gsap.fromTo(
          titleGroup,
          { x: -22 * scale, opacity: 0.35 },
          {
            x: 0,
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: header,
              start: 'top 92%',
              end: 'top 62%',
              scrub: 0.4,
            },
          }
        );
      }
    }

    // 8. 關於頁經歷時間軸進度線與節點滑入
    if (timelineTrack) {
      const fill = timelineTrack.querySelector<HTMLElement>('.timeline-line-fill');
      if (fill) {
        gsap.fromTo(
          fill,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: timelineTrack,
              start: 'top 72%',
              end: 'bottom 78%',
              scrub: 0.4,
            },
          }
        );
      }

      const items = timelineTrack.querySelectorAll<HTMLElement>('.timeline-item');
      items.forEach((item) => {
        const content = item.querySelector<HTMLElement>('.timeline-content');
        ScrollTrigger.create({
          trigger: item,
          start: 'top 70%',
          onEnter: () => {
            item.classList.add('is-active');
            if (content && !isMobile) {
              gsap.fromTo(
                content,
                { x: -14 * scale, opacity: 0.45 },
                { x: 0, opacity: 1, duration: 0.55, ease: 'power3.out', overwrite: 'auto' }
              );
            }
          },
          onLeaveBack: () => item.classList.remove('is-active'),
        });
      });
    }
  });

  rafRefresh = requestAnimationFrame(() => {
    ScrollTrigger.refresh();
  });

  cleanupFns.push(() => {
    if (rafRefresh) cancelAnimationFrame(rafRefresh);
    ctx.revert();
    ScrollTrigger.getAll().forEach((st) => st.kill());
  });
}

export function cleanupParallax() {
  for (const fn of cleanupFns) fn();
  cleanupFns = [];
}
