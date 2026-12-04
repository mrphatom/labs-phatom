import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

export function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);

  const [labelText, setLabelText] = useState<'DRAG' | 'LIVE SITE' | ''>('');
  const [isMobile, setIsMobile] = useState(true);

  useEffect(() => {
    const check = () => {
      setIsMobile(window.innerWidth < 768 || 'ontouchstart' in window);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    if (isMobile) return;
    const dot = dotRef.current;
    const label = labelRef.current;
    if (!dot || !label) return;

    const xDot = gsap.quickTo(dot, 'x', { duration: 0.35, ease: 'power3.out' });
    const yDot = gsap.quickTo(dot, 'y', { duration: 0.35, ease: 'power3.out' });
    const xLabel = gsap.quickTo(label, 'x', { duration: 0.35, ease: 'power3.out' });
    const yLabel = gsap.quickTo(label, 'y', { duration: 0.35, ease: 'power3.out' });

    // Start offscreen cleanly without layout reads
    gsap.set(dot, { x: -100, y: -100, force3D: true });
    gsap.set(label, { x: -100, y: -100, force3D: true });

    const onMove = (e: PointerEvent) => {
      xDot(e.clientX - 5);
      yDot(e.clientY - 5);
      xLabel(e.clientX + 15);
      yLabel(e.clientY - 10);
    };

    const onOver = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('.processcard')) setLabelText('DRAG');
      else if (target.closest('.ourwork')) setLabelText('LIVE SITE');
    };

    const onOut = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('.processcard') || target.closest('.ourwork')) {
        const related = (e as MouseEvent).relatedTarget as HTMLElement | null;
        if (!related || (!related.closest('.processcard') && !related.closest('.ourwork'))) {
          setLabelText('');
        }
      }
    };

    document.addEventListener('pointermove', onMove, { passive: true, capture: true });
    document.addEventListener('mouseover', onOver, { passive: true, capture: true });
    document.addEventListener('mouseout', onOut, { passive: true, capture: true });

    return () => {
      document.removeEventListener('pointermove', onMove, true);
      document.removeEventListener('mouseover', onOver, true);
      document.removeEventListener('mouseout', onOut, true);
    };
  }, [isMobile]);

  if (isMobile) return null;

  const hasLabel = labelText !== '';

  return (
    <>
      <div
        ref={dotRef}
        style={{ width: '10px', height: '10px', left: 0, top: 0, borderRadius: '5px' }}
        className="fixed pointer-events-none z-[9999] rounded-full bg-white mix-blend-difference max-md:hidden will-change-transform"
      />
      <div
        ref={labelRef}
        style={{
          left: 0,
          top: 0,
          opacity: hasLabel ? 1 : 0,
          transition: hasLabel ? 'none' : 'opacity 0.2s ease-in-out',
        }}
        className={`fixed pointer-events-none z-[9999] text-white mix-blend-difference font-semibold text-sm font-sans max-md:hidden will-change-transform ${
          hasLabel ? 'cursor-text-blink' : ''
        }`}
      >
        {labelText}
      </div>
    </>
  );
}
