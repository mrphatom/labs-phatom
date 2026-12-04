import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AppLink } from '../context/RouterContext';
import { CurtainTransition } from './CurtainTransition';
import { FallText } from './FallText';
import { RevealText } from './RevealText';
import { ParticleButton } from './ParticleButton';
import { WorkCardWebGL } from './WorkCardWebGL';

gsap.registerPlugin(ScrollTrigger);

const WORKS = [
  {
    title: 'Gadgets Store',
    tags: 'E-COMMERCE • REACT • STOREFRONT',
    summary: 'Hardware retail storefront with instant product filtering, clean cart architecture, and mobile-first checkout flow.',
    alt: 'Gadgets Store — bespoke React & TypeScript hardware e-commerce storefront designed by Phatom Labs',
    href: 'https://github.com/mrphatom/GadgetsStore-',
    src: '/assets/showcase/gadgets-store.webp',
    depthMap: '/assets/showcase/gadgets-store-depth.webp',
    align: 'left' as const,
    tracking: 'tracking-wide',
  },
  {
    title: 'Haywhy Showroom',
    tags: 'PROPERTY • MOTION • WEB DESIGN',
    summary: 'Architectural residence showcase pairing editorial Swiss grids with fluid scroll choreography and direct enquiry routing.',
    alt: 'Haywhy Constructions Showroom — architectural property website engineered with custom motion choreography',
    href: 'https://github.com/mrphatom/haywhyconstructions',
    src: '/assets/showcase/haywhy-showroom.webp',
    depthMap: '/assets/showcase/haywhy-showroom-depth.webp',
    align: 'right' as const,
    tracking: '',
  },
  {
    title: 'Orbit Utility',
    tags: 'INTERACTIVE • CANVAS • UI',
    summary: 'Precision radial focus instrument built with 60fps HTML5 Canvas rendering and zero-jank state updates.',
    alt: 'Orbit Utility — minimalist radial focal timer web app built with HTML5 Canvas and Tailwind CSS',
    href: 'https://github.com/mrphatom/orbittimer',
    src: '/assets/showcase/orbit-utility.webp',
    depthMap: '/assets/showcase/orbit-utility-depth.webp',
    align: 'left' as const,
    tracking: 'tracking-wide',
  },
  {
    title: 'Phatom Studio',
    tags: 'WEB DESIGN • SYSTEMS • 3D',
    summary: 'Interactive design-engineering system uniting procedural Three.js geometry, semantic tokens, and kinetic typography.',
    alt: 'Phatom Studio — founder-led web design, design systems, and procedural 3D WebGL engineering showcase',
    href: 'https://phatom.dev/',
    src: '/assets/showcase/phatom-studio.webp',
    depthMap: '/assets/showcase/phatom-studio-depth.webp',
    align: 'right' as const,
    tracking: '',
  },
];

export function FeaturedWorkSection() {
  const dialTriggerRef = useRef<HTMLDivElement>(null);
  const majorTicksRef = useRef<(HTMLDivElement | null)[]>([]);
  const minorTicksRef = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const triggerEl = dialTriggerRef.current;
    if (!triggerEl) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: triggerEl,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.2,
        },
      });

      for (let h = 0; h < 12; h++) {
        const major = majorTicksRef.current[h];
        if (major) {
          tl.to(major, { opacity: 1, duration: 0.05 }, h * 0.08);
        }
        for (let m = 1; m <= 4; m++) {
          const minor = minorTicksRef.current[h * 5 + m];
          if (minor) {
            tl.to(minor, { opacity: 1, duration: 0.02 }, h * 0.08 + m * 0.012);
          }
        }
      }
    });

    return () => ctx.revert();
  }, []);

  return (
    <section className="w-full" id="work">
      <div className="-mt-[30vh] pointer-events-none relative z-[100]">
        <CurtainTransition variant="lime" />
      </div>

      <div className="h-fit pb-[10vh] relative overflow-clip w-full bg-lime-400 px-0 max-md:px-[6vw]">
        <FallText variant="black">
          <h2 className="text-[16vw] text-center md:text-[8vw] leading-none font-semibold font-display uppercase">
            SELECTED BUILDS
          </h2>
        </FallText>

        <div className="w-full relative mt-[10vw] px-[10vw] max-md:px-0">
          {/* Sticky 60-tick radial clock dial & diagonal hairlines */}
          <div ref={dialTriggerRef} className="w-full h-full absolute top-0 left-0 pointer-events-none">
            <div className="h-screen overflow-clip w-full sticky inset-0 flex items-center justify-center">
              <div className="h-px w-full bg-white/50 absolute top-1/2 -translate-y-1/2 left-0" />
              <div className="h-px w-[200vmax] -rotate-25 max-md:-rotate-45 bg-white/50 absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2" />

              <div className="relative w-[40vmax] h-[40vmax]">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div
                    key={`major-${i}`}
                    ref={(el) => {
                      majorTicksRef.current[i] = el;
                    }}
                    className="absolute w-[0.25vmax] h-[2.5vmax] bg-white origin-bottom"
                    style={{
                      left: '50%',
                      top: 0,
                      opacity: 0.3,
                      transform: `translateX(-50%) rotate(${i * 30}deg)`,
                      transformOrigin: '50% 20vmax',
                    }}
                  />
                ))}
                {Array.from({ length: 60 }).map((_, i) => (
                  <div
                    key={`minor-${i}`}
                    ref={(el) => {
                      minorTicksRef.current[i] = el;
                    }}
                    className="absolute bg-white origin-bottom"
                    style={{
                      width: i % 5 === 0 ? '0px' : '0.12vmax',
                      height: i % 5 === 0 ? '0px' : '1.25vmax',
                      left: '50%',
                      top: '1vmax',
                      opacity: 0.3,
                      transform: `translateX(-50%) rotate(${i * 6}deg)`,
                      transformOrigin: '50% 19vmax',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* 4 Staggered Work Cards */}
          {WORKS.map((work, idx) => (
            <div
              key={work.title}
              className={`w-[35vw] relative z-10 max-md:w-full ${
                work.align === 'right' ? 'ml-auto' : ''
              } ${idx === 0 ? 'mt-[5vh] md:mt-[10vh]' : 'mt-0 max-md:mt-[5vh]'}`}
            >
              <a
                href={work.href}
                target="_blank"
                rel="noopener noreferrer"
                className="block ourwork rounded-[2vw] md:rounded-[1vw] max-md:h-[35vh] h-[25vw] overflow-hidden"
              >
                <WorkCardWebGL
                  src={work.src}
                  depthMap={work.depthMap}
                  alt={work.alt}
                  className="w-full h-full"
                />
              </a>
              <div className="mt-4 px-2 w-full flex justify-between items-baseline gap-4">
                <FallText variant="black">
                  <h3
                    className={`text-[2vw] max-md:text-[6vw] ${work.tracking} font-semibold font-display uppercase`}
                  >
                    {work.title}
                  </h3>
                </FallText>
                <RevealText variant="black">
                  <p className="text-[1.1vw] max-md:text-[3.5vw] font-sans font-medium text-black/80 mt-1">
                    {work.tags}
                  </p>
                </RevealText>
              </div>
              <p className="px-2 mt-1.5 text-sm md:text-[0.95vw] font-sans text-black/75 leading-snug max-w-[92%]">
                {work.summary}
              </p>
            </div>
          ))}
        </div>

        {/* Curiosity CTA Block */}
        <div className="w-full mt-[10vw] px-[3vw] max-md:px-0 relative z-[110]">
          <FallText variant="black">
            <h2 className="text-[12vw] md:text-[8vw] w-full md:w-[54%] leading-none font-semibold font-display uppercase">
              Ready to outgrow a template website?
            </h2>
          </FallText>

          <div className="w-full md:w-[36%] ml-auto mt-[5vh] md:mt-0">
            <RevealText variant="black">
              <p className="text-[4vw] md:text-[1.28vw] font-sans max-md:leading-tight text-black">
                Whether you need a fresh conversion-focused build or surgical upgrades to your
                existing service pages, Phatom Labs maps the architecture cleanly before a line of
                code is written. One engineer from teardown to launch.
              </p>
            </RevealText>
            <AppLink href="/contact">
              <ParticleButton className="mt-[3vh] bg-black text-white">Start Your Build</ParticleButton>
            </AppLink>
          </div>
        </div>

        <div className="w-full h-[10vh]" />
      </div>
    </section>
  );
}
