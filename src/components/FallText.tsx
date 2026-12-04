import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

interface FallTextProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  variant?: 'lime' | 'black';
}

export function FallText({
  children,
  className = '',
  delay = 0,
  variant = 'lime',
}: FallTextProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const pillColor = variant === 'black' ? '#000000' : '#a3e635';
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: reduce)', () => {
      gsap.set(outer, { opacity: 0 });
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: outer,
          start: 'top 85%',
          toggleActions: 'play none none none',
        },
        delay,
      });
      tl.to(outer, { opacity: 1, duration: 0.6, ease: 'power2.out' });
      return () => {
        tl.scrollTrigger?.kill();
        tl.kill();
      };
    });

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      let split: SplitText | null = null;
      let tl: gsap.core.Timeline | null = null;
      let cancelled = false;

      const init = () => {
        if (cancelled) return;
        split = new SplitText(inner, { type: 'words' });
        const covers: HTMLDivElement[] = split.words.map((word) => {
          const el = word as HTMLElement;
          gsap.set(el, { display: 'inline-block', position: 'relative' });
          const rect = el.getBoundingClientRect();
          const cover = document.createElement('div');
          cover.style.position = 'absolute';
          cover.style.top = '0';
          cover.style.left = '50%';
          cover.style.transform = 'translateX(-50%)';
          cover.style.zIndex = '10';
          cover.style.width = `${rect.width * 1.1}px`;
          cover.style.height = `${rect.height * 0.9}px`;
          cover.style.background = pillColor;
          cover.style.borderRadius = '0.5vw';
          cover.style.pointerEvents = 'none';
          el.appendChild(cover);
          return cover;
        });

        tl = gsap.timeline({
          scrollTrigger: {
            trigger: outer,
            start: 'top 82%',
            end: 'bottom 30%',
            toggleActions: 'play none none none',
          },
          delay,
          onComplete: () => {
            covers.forEach((c) => {
              c.style.display = 'none';
            });
          },
        });

        tl.to(covers, {
          y: () => gsap.utils.random(1200, 1600),
          x: () => gsap.utils.random(-150, 150),
          rotation: () => gsap.utils.random(-360, 360),
          opacity: 1,
          force3D: true,
          duration: 1,
          ease: 'power2.in',
          stagger: 0.02,
        });
      };

      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(init);
      } else {
        init();
      }

      return () => {
        cancelled = true;
        tl?.scrollTrigger?.kill();
        tl?.kill();
        split?.revert();
      };
    });

    return () => mm.revert();
  }, [delay, variant]);

  return (
    <div ref={outerRef} className={`fall-text ${className}`}>
      <div ref={innerRef}>{children}</div>
    </div>
  );
}
