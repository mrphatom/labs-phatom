import React, { useCallback, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useRouter } from '../context/RouterContext';

export function PageTransition({ children }: { children: React.ReactNode }) {
  const { pathname, commitNavigation } = useRouter();
  const overlayRef = useRef<HTMLDivElement>(null);
  const colsRef = useRef<(HTMLDivElement | null)[]>([]);
  const transitioningRef = useRef(false);
  const isFirstMountRef = useRef(true);

  const revealPage = useCallback(() => {
    const cols = colsRef.current.filter(Boolean) as HTMLDivElement[];
    cols.forEach((col) => {
      col.style.transformOrigin = 'center top';
    });
    gsap.to(cols, {
      scaleY: 0,
      duration: 0.8,
      ease: 'power2.inOut',
      stagger: { from: 'edges', amount: 0.1 },
      onComplete: () => {
        transitioningRef.current = false;
        if (overlayRef.current) {
          overlayRef.current.style.pointerEvents = 'none';
        }
      },
    });
  }, []);

  const coverAndNavigate = useCallback(
    (targetUrl: string) => {
      if (transitioningRef.current || targetUrl === pathname) return;
      transitioningRef.current = true;

      if (overlayRef.current) {
        overlayRef.current.style.pointerEvents = 'auto';
      }

      const cols = colsRef.current.filter(Boolean) as HTMLDivElement[];
      cols.forEach((col) => {
        col.style.transformOrigin = 'center bottom';
      });

      gsap.fromTo(
        cols,
        { scaleY: 0 },
        {
          scaleY: 1,
          duration: 0.75,
          ease: 'power2.inOut',
          stagger: { from: 'center', amount: 0.1 },
          onComplete: () => {
            commitNavigation(targetUrl);
          },
        }
      );
    },
    [pathname, commitNavigation]
  );

  useEffect(() => {
    const handler = (e: Event) => {
      const url = (e as CustomEvent<{ url?: string }>).detail?.url;
      if (url && url !== pathname) {
        coverAndNavigate(url);
      }
    };
    window.addEventListener('navigate-with-transition', handler);
    return () => window.removeEventListener('navigate-with-transition', handler);
  }, [pathname, coverAndNavigate]);

  useEffect(() => {
    const cols = colsRef.current.filter(Boolean) as HTMLDivElement[];
    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      gsap.set(cols, { scaleY: 0 });
      if (overlayRef.current) overlayRef.current.style.pointerEvents = 'none';
      return;
    }

    gsap.set(cols, { scaleY: 1 });
    const timer = setTimeout(() => revealPage(), 100);
    return () => clearTimeout(timer);
  }, [pathname, revealPage]);

  return (
    <>
      <div
        ref={overlayRef}
        className="fixed top-0 left-0 w-full h-screen flex pointer-events-none"
        style={{ zIndex: 9999 }}
      >
        {Array.from({ length: 7 }).map((_, idx) => (
          <div
            key={idx}
            ref={(el) => {
              colsRef.current[idx] = el;
            }}
            className="flex-1 bg-lime-400"
            style={{ transformOrigin: 'center top', transform: 'scaleY(0)' }}
          />
        ))}
      </div>
      {children}
    </>
  );
}
