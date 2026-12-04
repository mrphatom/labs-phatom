import React, { useRef } from 'react';
import gsap from 'gsap';

interface FlipTextProps {
  children: React.ReactNode;
  className?: string;
}

export function FlipText({ children, className = '' }: FlipTextProps) {
  const topRef = useRef<HTMLSpanElement>(null);
  const bottomRef = useRef<HTMLSpanElement>(null);

  const onEnter = () => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.to(topRef.current, {
        rotationX: 90,
        y: '-100%',
        duration: 0.4,
        ease: 'power2.out',
        transformPerspective: 1000,
      });
      gsap.fromTo(
        bottomRef.current,
        { rotationX: -90 },
        {
          rotationX: 0,
          y: '0%',
          duration: 0.4,
          ease: 'power2.out',
          transformPerspective: 1000,
        }
      );
    });
    mm.add('(prefers-reduced-motion: reduce)', () => {
      gsap.to(topRef.current, { opacity: 0, duration: 0.2, ease: 'power2.out' });
      gsap.to(bottomRef.current, { opacity: 1, y: '0%', duration: 0.2, ease: 'power2.out' });
    });
  };

  const onLeave = () => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.to(topRef.current, {
        rotationX: 0,
        y: '0%',
        duration: 0.4,
        ease: 'power2.out',
      });
      gsap.to(bottomRef.current, {
        rotationX: 90,
        y: '100%',
        duration: 0.4,
        ease: 'power2.out',
      });
    });
    mm.add('(prefers-reduced-motion: reduce)', () => {
      gsap.to(topRef.current, { opacity: 1, duration: 0.2, ease: 'power2.out' });
      gsap.to(bottomRef.current, { opacity: 0, y: '100%', duration: 0.2, ease: 'power2.out' });
    });
  };

  return (
    <span
      className="relative overflow-clip inline-block cursor-pointer"
      style={{ transformStyle: 'preserve-3d', perspective: '1000px' }}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
    >
      <span ref={topRef} className={`block ${className}`} style={{ transformStyle: 'preserve-3d' }}>
        {children}
      </span>
      <span
        ref={bottomRef}
        aria-hidden="true"
        className={`block absolute top-0 left-0 translate-y-full ${className}`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {children}
      </span>
    </span>
  );
}
