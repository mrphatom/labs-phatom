import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

interface RevealTextProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  variant?: 'lime' | 'black';
}

export function RevealText({
  children,
  className = '',
  delay = 0,
  variant = 'lime',
}: RevealTextProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const curtainColor = variant === 'black' ? '#000000' : '#a3e635';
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
        split = new SplitText(inner, { type: 'lines' });
        const entries = split.lines.map((lineNode) => {
          const lineEl = lineNode as HTMLElement;
          gsap.set(lineEl, { display: 'block', position: 'relative', overflow: 'hidden' });

          const contentTarget = lineEl.children.length > 0 ? lineEl.children : lineEl;
          gsap.set(contentTarget, { opacity: 0 });

          const box = document.createElement('div');
          box.style.position = 'absolute';
          box.style.top = '0';
          box.style.left = '0';
          box.style.zIndex = '10';
          box.style.width = '100%';
          box.style.height = '100%';
          box.style.background = curtainColor;
          box.style.pointerEvents = 'none';
          box.style.transformOrigin = 'top center';
          box.style.transform = 'scaleY(0)';
          lineEl.appendChild(box);

          return { box, contentTarget };
        });

        tl = gsap.timeline({
          scrollTrigger: {
            trigger: outer,
            start: 'top 85%',
            end: 'bottom 30%',
            toggleActions: 'play none none none',
          },
          delay,
        });

        entries.forEach(({ box, contentTarget }, i) => {
          const t = i * 0.25;
          tl!.to(box, { scaleY: 1, force3D: true, duration: 0.4, ease: 'power2.inOut' }, t);
          tl!.to(contentTarget, { opacity: 1, duration: 0.01 }, t + 0.4);
          tl!.to(
            box,
            {
              scaleY: 0,
              force3D: true,
              transformOrigin: 'bottom center',
              duration: 0.4,
              ease: 'power2.inOut',
            },
            t + 0.4
          );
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
    <div ref={outerRef} className={`reveal-text ${className}`}>
      <div ref={innerRef}>{children}</div>
    </div>
  );
}
