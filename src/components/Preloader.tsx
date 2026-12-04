import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useLoadingStore } from '../store/useLoadingStore';
import { useRouter } from '../context/RouterContext';

export function Preloader() {
  const { pathname } = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const barTrackRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const columnsRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const progressTweenRef = useRef<gsap.core.Tween | null>(null);
  const startedRef = useRef(false);

  const isModelLoaded = useLoadingStore((s) => s.isModelLoaded);
  const isHDRILoaded = useLoadingStore((s) => s.isHDRILoaded);
  const setPreloaderDone = useLoadingStore((s) => s.setPreloaderDone);

  const [visible, setVisible] = useState(true);
  const [readyToFinish, setReadyToFinish] = useState(false);
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const proxy = { value: 0 };
    progressTweenRef.current = gsap.to(proxy, {
      value: 90,
      duration: 2.2,
      ease: 'power1.inOut',
      onUpdate: () => {
        setPercent(Math.round(proxy.value));
      },
    });

    // If on /contact (no 3D model) or assets take >2.4s, finish gracefully
    const fallbackMs = pathname === '/' ? 2400 : 550;
    const timer = setTimeout(() => {
      setReadyToFinish(true);
    }, fallbackMs);

    return () => {
      clearTimeout(timer);
      progressTweenRef.current?.kill();
    };
  }, [pathname]);

  useEffect(() => {
    if (isModelLoaded && isHDRILoaded) {
      setReadyToFinish(true);
    }
  }, [isModelLoaded, isHDRILoaded]);

  useEffect(() => {
    if (!readyToFinish) return;
    progressTweenRef.current?.kill();
    const proxy = { value: percent };
    const tween = gsap.to(proxy, {
      value: 100,
      duration: 0.45,
      ease: 'power2.out',
      onUpdate: () => {
        const next = Math.round(proxy.value);
        setPercent((prev) => Math.max(prev, next));
      },
    });
    return () => {
      tween.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readyToFinish]);

  useEffect(() => {
    if (!readyToFinish || percent < 100) return;

    const timer = setTimeout(() => {
      const tl = gsap.timeline();

      if (contentRef.current) {
        const animTexts = contentRef.current.querySelectorAll('.animate-text');
        if (animTexts.length > 0) {
          tl.to(animTexts, {
            yPercent: -100,
            opacity: 0,
            duration: 0.5,
            stagger: 0.05,
            ease: 'power3.inOut',
          });
        }
        if (counterRef.current) {
          tl.to(
            counterRef.current,
            {
              yPercent: -100,
              opacity: 0,
              duration: 0.6,
              ease: 'power3.inOut',
            },
            '-=0.4'
          );
        }
        if (barTrackRef.current) {
          tl.to(
            barTrackRef.current,
            {
              scaleX: 0,
              opacity: 0,
              duration: 0.4,
              ease: 'power3.inOut',
            },
            '-=0.5'
          );
        }
      }

      if (columnsRef.current) {
        const cols = columnsRef.current.querySelectorAll('.box');
        if (cols.length > 0) {
          tl.to(
            cols,
            {
              scaleY: 0,
              duration: 0.6,
              stagger: { from: 'edges', amount: 0.15 },
              ease: 'power3.inOut',
              onComplete: () => {
                setVisible(false);
                setPreloaderDone(true);
                setTimeout(() => {
                  if (rootRef.current) {
                    rootRef.current.style.display = 'none';
                  }
                }, 400);
              },
            },
            '-=0.1'
          );
        }
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [readyToFinish, percent, setPreloaderDone]);

  return (
    <div
      ref={rootRef}
      aria-hidden={!visible}
      className={`h-screen max-md:h-svh w-full fixed inset-0 z-[99999] flex items-center justify-center transition-opacity duration-500 ${
        visible ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
    >
      <div ref={columnsRef} className="absolute inset-0 flex">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="box flex-1 bg-lime-400 origin-top" />
        ))}
      </div>

      <div
        ref={contentRef}
        className="relative z-10 w-full h-full flex flex-col justify-between px-[3vw] py-[3vh]"
      >
        <div className="flex justify-between items-start">
          <div className="overflow-hidden">
            <span className="animate-text block text-[8vw] md:text-[4vw] font-display font-semibold text-black leading-none">
              PHATOM LABS
            </span>
          </div>
          <div className="text-right overflow-hidden">
            <p className="animate-text text-[3vw] md:text-[1vw] font-sans text-black/65 uppercase tracking-wider">
              Founder-Led Studio
            </p>
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center">
          <div className="relative overflow-hidden">
            <span
              ref={counterRef}
              className="text-[35vw] md:text-[25vw] font-display font-semibold text-black leading-none inline-block tabular-nums"
            >
              {percent}
            </span>
            <span className="animate-text absolute top-[2vw] right-[-8vw] md:right-[-5vw] text-[8vw] md:text-[4vw] font-display text-black">
              %
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-[2vh]">
          <div
            ref={barTrackRef}
            className="w-full h-[2px] bg-black/20 overflow-hidden origin-left"
          >
            <div
              className="h-full bg-black transition-all duration-100 ease-out origin-left"
              style={{ width: `${percent}%` }}
            />
          </div>
          <div className="flex justify-between items-end">
            <div className="overflow-hidden">
              <p className="animate-text text-[3vw] md:text-[1vw] font-sans text-black/65 uppercase tracking-wider">
                Calibrating 3D &amp; Motion
              </p>
            </div>
            <div className="text-right overflow-hidden">
              <p className="animate-text text-[4vw] md:text-[1.5vw] font-display text-black">
                {percent >= 100 ? 'ONLINE' : 'INITIALIZING'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
