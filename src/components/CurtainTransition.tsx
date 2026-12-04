import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface CurtainTransitionProps {
  variant?: 'lime' | 'black';
  className?: string;
}

export function CurtainTransition({
  variant = 'lime',
  className = '',
}: CurtainTransitionProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const ctx = gsap.context(() => {
      const boxes = gsap.utils.toArray<HTMLElement>('.box');
      gsap.set(boxes, { scaleY: 0, force3D: true });
      gsap
        .timeline({
          scrollTrigger: {
            trigger: container,
            start: 'top 100%',
            end: 'bottom top',
            scrub: 0.15,
          },
        })
        .to(boxes, {
          scaleY: 1,
          force3D: true,
          stagger: { from: 'center', amount: 0.1 },
        });
    }, container);

    return () => ctx.revert();
  }, []);

  const bg = variant === 'black' ? 'bg-black' : 'bg-lime-400';

  return (
    <div ref={containerRef} className={`h-[40vh] w-full flex pointer-events-none ${className}`}>
      {Array.from({ length: 7 }).map((_, i) => (
        <div
          key={i}
          className={`box mt-[1vh] flex-1 ${bg} origin-bottom will-change-transform`}
        />
      ))}
    </div>
  );
}
