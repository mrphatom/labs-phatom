import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { QRCodeSVG } from 'qrcode.react';
import { AppLink, useRouter } from '../context/RouterContext';
import { FlipText } from './FlipText';

interface MenuItemConfig {
  label: string;
  href?: string;
  fullWidth?: boolean;
  mobileOnly?: boolean;
}

const MENU_ITEMS: MenuItemConfig[] = [
  { label: 'Home', fullWidth: true, href: '/' },
  { label: 'Services', fullWidth: true },
  { label: 'Process', fullWidth: true },
  { label: 'Work', fullWidth: true },
  { label: 'Book a Call', mobileOnly: true, fullWidth: true, href: '/contact' },
];

const SECTION_STOPS = [
  { code: '01', label: 'HERO', id: null as string | null },
  { code: '02', label: 'SERVICES', id: 'services' },
  { code: '03', label: 'PROCESS', id: 'process' },
  { code: '04', label: 'WORK', id: 'work' },
  { code: '05', label: 'PHATOM', id: 'finale' },
  { code: '06', label: 'CONTACT', id: 'contact' },
];

const CHAMFER_OUTER =
  'polygon(11px 0, calc(100% - 11px) 0, 100% 11px, 100% calc(100% - 11px), calc(100% - 11px) 100%, 11px 100%, 0 calc(100% - 11px), 0 11px)';
const CHAMFER_INNER =
  'polygon(10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px), 0 10px)';
const CHAMFER_SM =
  'polygon(6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px), 0 6px)';

function MenuCard({
  item,
  itemRef,
  onSelect,
}: {
  item: MenuItemConfig;
  itemRef: (el: HTMLDivElement | null) => void;
  onSelect: (label: string) => void;
}) {
  const topRef = useRef<HTMLSpanElement>(null);
  const bottomRef = useRef<HTMLSpanElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const handleEnter = () => {
    if (isMobile) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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
  };

  const handleLeave = () => {
    if (isMobile) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.to(topRef.current, { rotationX: 0, y: '0%', duration: 0.4, ease: 'power2.out' });
    gsap.to(bottomRef.current, { rotationX: 90, y: '100%', duration: 0.4, ease: 'power2.out' });
  };

  const inner = (
    <div
      ref={cardRef}
      style={{ clipPath: CHAMFER_SM }}
      className={`bg-[#BBFD6A] px-6 py-3 max-md:px-4 max-md:py-2.5 flex items-center justify-center ${
        item.fullWidth ? 'w-full' : ''
      }`}
    >
      <span
        className="relative overflow-clip inline-block"
        style={{ transformStyle: 'preserve-3d', perspective: '1000px' }}
      >
        <span
          ref={topRef}
          className="text-black font-display text-[1.5vw] max-md:text-xl uppercase font-semibold whitespace-nowrap text-center block"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {item.label}
        </span>
        <span
          ref={bottomRef}
          aria-hidden="true"
          className="text-black font-display text-[1.5vw] max-md:text-xl uppercase font-semibold whitespace-nowrap text-center block absolute top-0 left-0 translate-y-full max-md:hidden"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {item.label}
        </span>
      </span>
    </div>
  );

  return (
    <div
      ref={itemRef}
      style={{ opacity: 0 }}
      className={`cursor-pointer relative z-10 ${item.mobileOnly ? 'hidden max-md:block' : ''} ${
        item.fullWidth ? 'w-full' : ''
      }`}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      onClick={() => onSelect(item.label)}
    >
      {item.href ? (
        <AppLink href={item.href} className="block w-full">
          {inner}
        </AppLink>
      ) : (
        inner
      )}
    </div>
  );
}

export function Navbar() {
  const { pathname, navigate } = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const drawerRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const itemsRef = useRef<(HTMLDivElement | null)[]>([]);
  const qrRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const animatingRef = useRef(false);
  const hasOpenedOnceRef = useRef(false);

  // Direct DOM refs for zero-React-rerender 60/120fps scroll telemetry
  const outerBezelRef = useRef<HTMLDivElement>(null);
  const progressRailRef = useRef<HTMLDivElement>(null);
  const hexMarkRef = useRef<SVGSVGElement>(null);
  const drumRef = useRef<HTMLDivElement>(null);
  const vernierTicksRef = useRef<(HTMLSpanElement | null)[]>([]);
  const pctLabelRef = useRef<HTMLSpanElement>(null);
  const activeIdxRef = useRef(0);
  const darkSurfaceRef = useRef(false);

  const sessionUrl = useMemo(() => {
    const id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `phatom-${Math.random().toString(36).slice(2, 10)}`;
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://labs.phatom.dev';
    return `${origin}/controller/${id}`;
  }, []);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // High-frequency scroll telemetry (pure DOM mutations, zero React re-renders)
  useEffect(() => {
    let rafId: number | null = null;

    const updateTelemetry = () => {
      rafId = null;

      const isContact = pathname === '/contact';
      const maxScroll = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      const y = window.scrollY;
      const pct = Math.min(1, Math.max(0, y / maxScroll));

      if (progressRailRef.current) {
        progressRailRef.current.style.transform = `scaleX(${pct})`;
      }

      if (hexMarkRef.current) {
        hexMarkRef.current.style.transform = `rotate(${(pct * 360).toFixed(1)}deg)`;
      }

      if (pctLabelRef.current) {
        pctLabelRef.current.textContent = `${String(Math.round(pct * 100)).padStart(2, '0')}%`;
      }

      const ticks = vernierTicksRef.current;
      const litCount = Math.round(pct * ticks.length);
      for (let i = 0; i < ticks.length; i++) {
        const el = ticks[i];
        if (!el) continue;
        const lit = i < litCount || (i === 0 && pct > 0.01);
        el.style.opacity = lit ? '1' : '0.22';
        el.style.transform = lit ? 'scaleY(1)' : 'scaleY(0.55)';
      }

      let nextIdx = 0;
      let isDarkGround = false;

      if (isContact) {
        nextIdx = 5;
      } else {
        const vhMid = window.innerHeight * 0.45;
        const servicesEl = document.getElementById('services');
        const processEl = document.getElementById('process');
        const workEl = document.getElementById('work');
        const darkEl = document.querySelector('.weare');

        if (darkEl && darkEl.getBoundingClientRect().top <= vhMid) {
          nextIdx = 4;
          isDarkGround = true;
        } else if (workEl && workEl.getBoundingClientRect().top <= vhMid) {
          nextIdx = 3;
        } else if (processEl && processEl.getBoundingClientRect().top <= vhMid) {
          nextIdx = 2;
        } else if (servicesEl && servicesEl.getBoundingClientRect().top <= vhMid) {
          nextIdx = 1;
        } else {
          nextIdx = 0;
        }

        if (darkEl && darkEl.getBoundingClientRect().top < window.innerHeight * 0.85) {
          isDarkGround = true;
        }
      }

      if (nextIdx !== activeIdxRef.current && drumRef.current) {
        activeIdxRef.current = nextIdx;
        drumRef.current.style.transform = `translate3d(0, -${nextIdx * 15}px, 0)`;
      }

      if (isDarkGround !== darkSurfaceRef.current && outerBezelRef.current) {
        darkSurfaceRef.current = isDarkGround;
        outerBezelRef.current.style.background = isDarkGround
          ? 'linear-gradient(135deg, rgba(187,253,106,0.55) 0%, rgba(255,255,255,0.22) 50%, rgba(187,253,106,0.55) 100%)'
          : 'linear-gradient(135deg, rgba(187,253,106,0.35) 0%, rgba(255,255,255,0.16) 50%, rgba(187,253,106,0.35) 100%)';
      }
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(updateTelemetry);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    updateTelemetry();

    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [pathname]);

  // Menu drawer spring open & gravity-drop collapse choreography
  useEffect(() => {
    const cards = itemsRef.current.filter(Boolean) as HTMLDivElement[];
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (isOpen) {
      hasOpenedOnceRef.current = true;
      cards.forEach((c) => gsap.killTweensOf(c));
      if (backdropRef.current) gsap.killTweensOf(backdropRef.current);
      if (qrRef.current) gsap.killTweensOf(qrRef.current);

      if (prefersReduced) {
        gsap.fromTo(
          backdropRef.current,
          { opacity: 0, scale: 1 },
          {
            opacity: 1,
            duration: 0.2,
            ease: 'power2.out',
            onComplete: () => {
              cards.forEach((card, i) => {
                gsap.set(card, { opacity: 0, scale: 1, x: 0, y: 0, rotation: 0 });
                gsap.to(card, {
                  opacity: 1,
                  duration: 0.2,
                  delay: 0.05 * i,
                  ease: 'power2.out',
                  onComplete: () => {
                    if (i === cards.length - 1) animatingRef.current = false;
                  },
                });
              });
              if (qrRef.current && !isMobile) {
                gsap.set(qrRef.current, { opacity: 0, scale: 1, x: 0, y: 0, rotation: 0 });
                gsap.to(qrRef.current, { opacity: 1, duration: 0.2, delay: 0.1, ease: 'power2.out' });
              }
            },
          }
        );
      } else {
        cards.forEach((card) => {
          gsap.set(card, { scale: 0, opacity: 0, y: 0, x: 0, rotation: 0 });
        });
        if (qrRef.current && !isMobile) {
          gsap.set(qrRef.current, { scale: 0, opacity: 0, y: 0, x: 0, rotation: 0 });
        }

        gsap.fromTo(
          backdropRef.current,
          { scale: 0, opacity: 0 },
          {
            scale: 1,
            opacity: 1,
            duration: 0.4,
            ease: 'back.out(1.7)',
            onComplete: () => {
              cards.forEach((card, i) => {
                gsap.killTweensOf(card);
                gsap.set(card, { scale: 0, opacity: 1, y: 0, x: 0, rotation: 0 });
                gsap.to(card, {
                  scale: 1,
                  opacity: 1,
                  duration: 0.5,
                  delay: 0.1 * i,
                  ease: 'back.out(1.7)',
                  onComplete: () => {
                    if (i === cards.length - 1) animatingRef.current = false;
                  },
                });
              });

              if (qrRef.current && !isMobile) {
                gsap.killTweensOf(qrRef.current);
                gsap.set(qrRef.current, { scale: 0, opacity: 0, y: 0, x: 0, rotation: 0 });
                gsap.to(qrRef.current, {
                  scale: 1,
                  opacity: 1,
                  duration: 0.5,
                  delay: 0.2,
                  ease: 'back.out(1.7)',
                });
              }
            },
          }
        );
      }
    } else if (hasOpenedOnceRef.current) {
      cards.forEach((c) => gsap.killTweensOf(c));
      if (backdropRef.current) gsap.killTweensOf(backdropRef.current);
      if (qrRef.current) gsap.killTweensOf(qrRef.current);

      if (prefersReduced) {
        cards.forEach((card, i) => {
          gsap.to(card, { opacity: 0, duration: 0.2, ease: 'power2.out', delay: 0.02 * i });
        });
        if (qrRef.current && !isMobile) {
          gsap.to(qrRef.current, { opacity: 0, duration: 0.2, ease: 'power2.out', delay: 0.05 });
        }
        gsap.to(backdropRef.current, {
          opacity: 0,
          duration: 0.2,
          ease: 'power2.out',
          onComplete: () => {
            animatingRef.current = false;
          },
        });
      } else {
        cards.forEach((card, i) => {
          gsap.to(card, {
            y: () => gsap.utils.random(1200, 1600),
            x: () => gsap.utils.random(-150, 150),
            rotation: () => gsap.utils.random(-360, 360),
            opacity: 0,
            duration: 1,
            ease: 'power2.in',
            delay: 0.02 * i,
          });
        });

        if (qrRef.current && !isMobile) {
          gsap.to(qrRef.current, {
            y: () => gsap.utils.random(1200, 1600),
            x: () => gsap.utils.random(-150, 150),
            rotation: () => gsap.utils.random(-360, 360),
            opacity: 0,
            duration: 1,
            ease: 'power2.in',
            delay: 0.1,
          });
        }

        gsap.to(backdropRef.current, {
          scale: 0,
          opacity: 0,
          duration: 0.6,
          ease: 'power2.in',
          onComplete: () => {
            animatingRef.current = false;
          },
        });
      }
    }
  }, [isOpen, isMobile]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (!isOpen || animatingRef.current) return;
      const target = e.target as Node;
      if (drawerRef.current?.contains(target) || navRef.current?.contains(target)) return;
      animatingRef.current = true;
      setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [isOpen]);

  const handleToggle = () => {
    if (animatingRef.current) return;
    animatingRef.current = true;
    setIsOpen((prev) => !prev);
  };

  const jumpToSection = (sectionId: string | null) => {
    if (sectionId === 'contact') {
      navigate('/contact');
      return;
    }
    if (pathname !== '/') {
      if (sectionId) sessionStorage.setItem('scrollToSection', sectionId);
      navigate('/');
      return;
    }
    if (!sectionId) {
      if (window.__lenis) window.__lenis.scrollTo(0);
      else window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const target =
      sectionId === 'finale'
        ? document.querySelector('.weare')
        : document.getElementById(sectionId);
    if (target) {
      if (window.__lenis) window.__lenis.scrollTo(target as HTMLElement, { offset: 0 });
      else target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSelectItem = (label: string) => {
    const sectionMap: Record<string, string> = {
      Work: 'work',
      Process: 'process',
      Services: 'services',
    };
    const sectionId = sectionMap[label];
    if (sectionId) {
      jumpToSection(sectionId);
    }
    if (isOpen && !animatingRef.current) {
      animatingRef.current = true;
      setIsOpen(false);
    }
  };

  return (
    <>
      {/* Chamfered Pop-up Menu Drawer */}
      <div
        ref={drawerRef}
        className={`fixed flex flex-col items-center justify-center bottom-[6.4rem] max-md:bottom-[5.4rem] left-1/2 -translate-x-1/2 z-[140] w-[42vw] min-w-[520px] max-md:w-[92vw] max-md:min-w-0 min-h-[300px] max-md:min-h-auto ${
          isOpen ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        <div
          ref={backdropRef}
          className="absolute inset-0 p-[1px] will-change-transform"
          style={{
            transform: 'scale(0)',
            opacity: 0,
            transformOrigin: 'center bottom',
            clipPath: CHAMFER_OUTER,
            background:
              'linear-gradient(135deg, rgba(187,253,106,0.45) 0%, rgba(255,255,255,0.16) 50%, rgba(187,253,106,0.45) 100%)',
          }}
        >
          <div
            className="w-full h-full bg-[#090909]"
            style={{ clipPath: CHAMFER_INNER }}
          />
        </div>

        <div className="relative p-6 max-md:p-4 z-10 w-full">
          <div
            className={`grid ${isMobile ? 'grid-cols-1' : 'grid-cols-2'} gap-4 max-md:gap-3 w-full`}
          >
            <div className="flex flex-col items-stretch justify-center gap-3 max-md:gap-2">
              {MENU_ITEMS.map((item, idx) => (
                <MenuCard
                  key={item.label}
                  item={item}
                  itemRef={(el) => {
                    itemsRef.current[idx] = el;
                  }}
                  onSelect={handleSelectItem}
                />
              ))}
            </div>

            {!isMobile && (
              <div className="flex items-center justify-center">
                <div
                  ref={qrRef}
                  style={{ opacity: 0, transform: 'scale(0)' }}
                  className="w-full h-full min-h-[15rem] max-md:hidden rounded-lg flex flex-col items-center justify-center p-6"
                >
                  <div className="bg-white p-4" style={{ clipPath: CHAMFER_SM }}>
                    <QRCodeSVG
                      value={sessionUrl}
                      size={160}
                      level="M"
                      bgColor="#ffffff"
                      fgColor="#000000"
                      className="w-40 h-40"
                    />
                  </div>
                  <div className="mt-4 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-zinc-500" />
                    <p className="font-sans text-sm text-zinc-400">Control with phone</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Precision Chamfered Vernier Instrument Dock */}
      <nav
        ref={navRef}
        aria-label="Primary navigation"
        className="fixed bottom-5 max-md:bottom-4 left-1/2 -translate-x-1/2 z-[150] w-[42vw] min-w-[540px] max-w-[740px] max-md:w-[92vw] max-md:min-w-0 select-none"
      >
        {/* Outer 1px chamfered metallic-lime bezel (stays crisp even on pure black finale) */}
        <div
          ref={outerBezelRef}
          className="p-[1px] shadow-[0_18px_40px_-14px_rgba(0,0,0,0.65)] transition-colors duration-300"
          style={{
            clipPath: CHAMFER_OUTER,
            background:
              'linear-gradient(135deg, rgba(187,253,106,0.35) 0%, rgba(255,255,255,0.16) 50%, rgba(187,253,106,0.35) 100%)',
          }}
        >
          {/* Inner matte obsidian instrument chassis */}
          <div
            className="relative bg-[#090909] text-white overflow-hidden"
            style={{ clipPath: CHAMFER_INNER }}
          >
            {/* Top 2px live lime vernier scroll rail */}
            <div className="relative w-full h-[2px] bg-white/10">
              <div
                ref={progressRailRef}
                className="absolute inset-0 bg-[#BBFD6A] origin-left will-change-transform"
                style={{ transform: 'scaleX(0)' }}
              />
            </div>

            {/* Main 3-module split instrument row */}
            <div className="flex items-stretch justify-between">
              {/* LEFT MODULE: Mechanical Shutter Trigger + Live Section Drum */}
              <button
                type="button"
                onClick={handleToggle}
                aria-expanded={isOpen}
                aria-label={isOpen ? 'Close menu' : 'Open menu'}
                className="group flex items-center gap-3 px-3.5 py-2.5 max-md:px-3 max-md:py-2.5 cursor-pointer hover:bg-white/[0.04] transition-colors duration-200"
              >
                <div
                  style={{ clipPath: CHAMFER_SM }}
                  className="bg-[#BBFD6A] w-9 h-9 max-md:w-8 max-md:h-8 flex flex-col items-center justify-center gap-[4px] shrink-0 group-hover:scale-[1.04] transition-transform duration-200"
                >
                  <span
                    className={`w-4 h-[2px] bg-black transition-transform duration-300 ${
                      isOpen ? 'rotate-45 translate-y-[6px]' : ''
                    }`}
                  />
                  <span
                    className={`w-4 h-[2px] bg-black transition-opacity duration-200 ${
                      isOpen ? 'opacity-0' : ''
                    }`}
                  />
                  <span
                    className={`w-4 h-[2px] bg-black transition-transform duration-300 ${
                      isOpen ? '-rotate-45 -translate-y-[6px]' : ''
                    }`}
                  />
                </div>

                {/* Live rolling section readout + menu state */}
                <div className="flex flex-col items-start leading-none text-left min-w-[76px] max-md:min-w-[66px]">
                  <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#BBFD6A]/80 mb-[3px]">
                    {isOpen ? 'CLOSE' : 'MENU'}
                  </span>
                  <div className="h-[15px] overflow-hidden relative w-full">
                    <div
                      ref={drumRef}
                      className="transition-transform duration-300 ease-out will-change-transform"
                      style={{ transform: 'translate3d(0, 0%, 0)' }}
                    >
                      {SECTION_STOPS.map((st) => (
                        <div
                          key={st.code}
                          className="h-[15px] flex items-center gap-1.5 text-[12px] font-sans font-semibold tracking-wider text-white/90 uppercase whitespace-nowrap"
                        >
                          <span className="text-zinc-500 font-mono text-[10px]">{st.code}</span>
                          <span>{st.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </button>

              {/* Vertical architectural hairline divider */}
              <div className="w-px bg-white/12 my-2" />

              {/* CENTER MODULE: Scroll-Rotating Hex Emblem + PHATOM + 12-Tick Live Vernier */}
              <div className="flex-1 flex items-center justify-center gap-4 px-4 max-md:px-2">
                <AppLink
                  href="/"
                  onClick={() => {
                    if (isOpen && !animatingRef.current) {
                      animatingRef.current = true;
                      setIsOpen(false);
                    }
                  }}
                  className="flex items-center gap-2.5 group"
                >
                  <svg
                    ref={hexMarkRef}
                    viewBox="0 0 24 24"
                    className="w-5 h-5 max-md:w-4 max-md:h-4 text-[#BBFD6A] shrink-0 will-change-transform"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    aria-hidden="true"
                  >
                    <polygon points="12,2 21,7 21,17 12,22 3,17 3,7" />
                    <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
                  </svg>
                  <FlipText className="text-white font-display tracking-[0.08em] uppercase text-[1.45rem] max-md:text-xl leading-none">
                    Phatom
                  </FlipText>
                </AppLink>

                {/* Desktop 12-tick interactive scroll vernier + percentage readout */}
                <div className="hidden md:flex items-center gap-2.5 pl-3 border-l border-white/12">
                  <div
                    className="flex items-end gap-[3px] h-4"
                    role="group"
                    aria-label="Jump to section"
                  >
                    {Array.from({ length: 12 }).map((_, i) => {
                      const isMajor = i % 3 === 0;
                      const jumpTargets = [null, 'services', 'process', 'work'];
                      const targetId = jumpTargets[Math.min(Math.floor(i / 3), 3)];
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => jumpToSection(targetId)}
                          title={
                            targetId
                              ? `Jump to ${targetId}`
                              : 'Back to top'
                          }
                          className="h-full flex items-end cursor-pointer px-[1px] group/tick"
                          aria-label={targetId ? `Scroll to ${targetId}` : 'Scroll to top'}
                        >
                          <span
                            ref={(el) => {
                              vernierTicksRef.current[i] = el;
                            }}
                            className={`block w-[2px] origin-bottom transition-opacity duration-150 ${
                              isMajor ? 'h-3.5 bg-[#BBFD6A]' : 'h-2 bg-white'
                            }`}
                            style={{ opacity: i === 0 ? 1 : 0.22, transform: 'scaleY(0.55)' }}
                          />
                        </button>
                      );
                    })}
                  </div>
                  <span
                    ref={pctLabelRef}
                    className="font-mono text-[10px] tracking-wider text-zinc-400 tabular-nums w-[28px] text-right"
                  >
                    00%
                  </span>
                </div>
              </div>

              {/* Vertical architectural hairline divider */}
              <div className="w-px bg-white/12 my-2 max-md:hidden" />

              {/* RIGHT MODULE: Chamfered Shutter-Wipe CTA */}
              <div className="flex items-center p-2 max-md:pr-2.5">
                <AppLink
                  href="/contact"
                  onClick={() => {
                    if (isOpen && !animatingRef.current) {
                      animatingRef.current = true;
                      setIsOpen(false);
                    }
                  }}
                  style={{ clipPath: CHAMFER_SM }}
                  className="group/cta relative overflow-hidden bg-[#BBFD6A] text-black px-4 py-2 max-md:px-2.5 max-md:py-2 flex items-center gap-2 max-md:gap-1.5 font-display uppercase tracking-wider text-[1.05rem] max-md:text-[0.85rem] font-semibold leading-none whitespace-nowrap transition-transform duration-200 active:scale-95"
                >
                  {/* Inverted shutter wipe on hover */}
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 bg-[#1b1b1b] translate-y-full group-hover/cta:translate-y-0 transition-transform duration-300 ease-out"
                  />
                  <span className="relative z-10 flex items-center gap-2 max-md:gap-1.5 whitespace-nowrap group-hover/cta:text-[#BBFD6A] transition-colors duration-200">
                    <span className="relative inline-flex w-2 h-2 max-md:w-1.5 max-md:h-1.5 shrink-0">
                      <span className="absolute inline-flex h-full w-full rounded-full bg-current opacity-60 animate-ping" />
                      <span className="relative inline-flex rounded-full h-full w-full bg-current" />
                    </span>
                    <FlipText className="font-display tracking-wider uppercase text-[1.05rem] max-md:text-[0.85rem] leading-none whitespace-nowrap">
                      Book a Call
                    </FlipText>
                  </span>
                </AppLink>
              </div>
            </div>
          </div>
        </div>
      </nav>
    </>
  );
}
