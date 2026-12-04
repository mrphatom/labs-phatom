import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';

interface ParticleButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  className?: string;
}

export function ParticleButton({
  children,
  className = 'bg-lime-400 text-black',
  onClick,
  disabled,
  type = 'button',
  ...rest
}: ParticleButtonProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const topTextRef = useRef<HTMLSpanElement>(null);
  const bottomTextRef = useRef<HTMLSpanElement>(null);
  const dotsRef = useRef<HTMLDivElement[]>([]);

  useEffect(() => {
    const btn = btnRef.current;
    if (!btn) return;
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const created: HTMLDivElement[] = [];
      const isBlackBg = className.includes('bg-black');
      for (let i = 0; i < 20; i++) {
        const dot = document.createElement('div');
        dot.className = `absolute w-1 h-1 md:w-2 md:h-2 ${
          isBlackBg ? 'bg-black' : 'bg-black'
        } rounded-full pointer-events-none z-10`;
        dot.style.left = '50%';
        dot.style.top = '50%';
        dot.style.opacity = '0';
        dot.style.transform = 'translate(-50%, -50%)';
        btn.appendChild(dot);
        created.push(dot);
      }
      dotsRef.current = created;

      return () => {
        created.forEach((d) => d.parentNode?.removeChild(d));
        dotsRef.current = [];
      };
    });

    return () => mm.revert();
  }, [className]);

  const handleEnter = () => {
    if (disabled) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: reduce)', () => {
      gsap.to(btnRef.current, { opacity: 0.8, duration: 0.2, ease: 'power2.out' });
    });
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.to(btnRef.current, { scale: 1.05, duration: 0.3, ease: 'power2.out' });
      gsap.to(topTextRef.current, {
        rotationX: 90,
        y: '-100%',
        duration: 0.4,
        ease: 'power2.out',
        transformPerspective: 1000,
      });
      gsap.fromTo(
        bottomTextRef.current,
        { rotationX: -90 },
        {
          rotationX: 0,
          y: '0%',
          duration: 0.4,
          ease: 'power2.out',
          transformPerspective: 1000,
        }
      );

      dotsRef.current.forEach((dot, idx) => {
        const angle = (idx / dotsRef.current.length) * Math.PI * 2;
        const radius = 80 + 40 * Math.random();
        const tx = Math.cos(angle) * radius;
        const ty = Math.sin(angle) * radius;
        gsap.killTweensOf(dot);
        gsap
          .timeline()
          .fromTo(
            dot,
            { x: 0, y: 0, opacity: 0, scale: 0.5 },
            {
              x: tx,
              y: ty,
              opacity: 0.8,
              scale: 1.5,
              duration: 0.6 + 0.3 * Math.random(),
              ease: 'power2.out',
            }
          )
          .to(dot, { opacity: 0, scale: 0, duration: 0.3, ease: 'power2.in' });
      });
    });
  };

  const handleLeave = () => {
    if (disabled) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: reduce)', () => {
      gsap.to(btnRef.current, { opacity: 1, duration: 0.2, ease: 'power2.out' });
    });
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.to(btnRef.current, { scale: 1, duration: 0.3, ease: 'power2.out' });
      gsap.to(topTextRef.current, { rotationX: 0, y: '0%', duration: 0.4, ease: 'power2.out' });
      gsap.to(bottomTextRef.current, {
        rotationX: 90,
        y: '100%',
        duration: 0.4,
        ease: 'power2.out',
      });
      dotsRef.current.forEach((dot) => {
        gsap.killTweensOf(dot);
        gsap.set(dot, { opacity: 0, x: 0, y: 0, scale: 0.5 });
      });
    });
  };

  const handleDown = () => {
    if (disabled) return;
    gsap.to(btnRef.current, { scale: 0.95, duration: 0.1, ease: 'power2.out' });
  };

  const handleUp = () => {
    if (disabled) return;
    gsap.to(btnRef.current, { scale: 1.05, duration: 0.1, ease: 'power2.out' });
  };

  return (
    <button
      ref={btnRef}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      onMouseDown={handleDown}
      onMouseUp={handleUp}
      style={{ overflow: 'visible' }}
      className={`text-[4vw] rounded cursor-pointer md:text-[1.5vw] tracking-wide font-semibold font-display uppercase px-3 py-1.5 md:px-4 md:py-2 relative disabled:opacity-50 disabled:cursor-not-allowed ${
        className.includes('text-') ? '' : 'text-black'
      } ${className}`}
      {...rest}
    >
      <span
        className="relative overflow-clip inline-block"
        style={{ transformStyle: 'preserve-3d', perspective: '1000px' }}
      >
        <span
          ref={topTextRef}
          className="inline-block"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {children}
        </span>
        <span
          ref={bottomTextRef}
          aria-hidden="true"
          className="inline-block absolute top-0 left-0 translate-y-full"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {children}
        </span>
      </span>
    </button>
  );
}
