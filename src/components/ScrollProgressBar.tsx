import { useEffect, useRef } from 'react';

export function ScrollProgressBar() {
  const thumbRef = useRef<HTMLDivElement>(null);
  const darkRef = useRef(false);

  useEffect(() => {
    const thumb = thumbRef.current;
    if (!thumb) return;

    let rafId: number | null = null;

    const update = () => {
      rafId = null;
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;

      // Thumb height is 25% of track, so moving 0..300% of its own height covers 0..75% of track
      thumb.style.transform = `translate3d(0, ${pct * 300}%, 0)`;

      const darkSection = document.querySelector('.weare');
      const shouldBeDark = darkSection
        ? darkSection.getBoundingClientRect().top < window.innerHeight * 0.7
        : false;

      if (shouldBeDark !== darkRef.current) {
        darkRef.current = shouldBeDark;
        thumb.classList.toggle('bg-white', shouldBeDark);
        thumb.classList.toggle('bg-black', !shouldBeDark);
      }
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(update);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    update();

    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div className="fixed right-[2%] top-1/2 -translate-y-1/2 w-1 md:w-1.5 h-[15vh] md:h-[20vh] rounded-full bg-zinc-600/20 z-[998] pointer-events-none">
      <div
        ref={thumbRef}
        className="absolute top-0 left-0 w-full h-[25%] rounded-full transition-colors duration-300 bg-black will-change-transform"
        style={{ transform: 'translate3d(0, 0%, 0)' }}
      />
    </div>
  );
}
