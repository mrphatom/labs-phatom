import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { Center } from '@react-three/drei';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { AppLink } from '../context/RouterContext';
import { CurtainTransition } from './CurtainTransition';
import { usePhatomEmblemGeometries } from './PhatomEmblem3D';

gsap.registerPlugin(ScrollTrigger, SplitText);

const VORTEX_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const VORTEX_FRAG = /* glsl */ `
  uniform float uFrequency;
  uniform float uDistortion;
  uniform vec3 uEmissionColor;
  uniform float uEmissionMultiplier;
  uniform float uTime;
  varying vec2 vUv;

  mat2 rot2(float a) {
    float s = sin(a);
    float c = cos(a);
    return mat2(c, -s, s, c);
  }

  vec3 gradHash(vec3 p) {
    vec3 q = vec3(
      dot(p, vec3(127.1, 311.7, 74.7)),
      dot(p, vec3(269.5, 183.3, 246.1)),
      dot(p, vec3(113.5, 271.9, 124.6))
    );
    return -1.0 + 2.0 * fract(sin(q) * 43758.5453123);
  }

  float gradNoise3(vec3 p) {
    vec3 cell = floor(p);
    vec3 fracP = fract(p);
    vec3 blend = fracP * fracP * (3.0 - 2.0 * fracP);

    float n000 = dot(gradHash(cell + vec3(0.0, 0.0, 0.0)), fracP - vec3(0.0, 0.0, 0.0));
    float n100 = dot(gradHash(cell + vec3(1.0, 0.0, 0.0)), fracP - vec3(1.0, 0.0, 0.0));
    float n010 = dot(gradHash(cell + vec3(0.0, 1.0, 0.0)), fracP - vec3(0.0, 1.0, 0.0));
    float n110 = dot(gradHash(cell + vec3(1.0, 1.0, 0.0)), fracP - vec3(1.0, 1.0, 0.0));
    float n001 = dot(gradHash(cell + vec3(0.0, 0.0, 1.0)), fracP - vec3(0.0, 0.0, 1.0));
    float n101 = dot(gradHash(cell + vec3(1.0, 0.0, 1.0)), fracP - vec3(1.0, 0.0, 1.0));
    float n011 = dot(gradHash(cell + vec3(0.0, 1.0, 1.0)), fracP - vec3(0.0, 1.0, 1.0));
    float n111 = dot(gradHash(cell + vec3(1.0, 1.0, 1.0)), fracP - vec3(1.0, 1.0, 1.0));

    float nx00 = mix(n000, n100, blend.x);
    float nx10 = mix(n010, n110, blend.x);
    float nx01 = mix(n001, n101, blend.x);
    float nx11 = mix(n011, n111, blend.x);

    return mix(mix(nx00, nx10, blend.y), mix(nx01, nx11, blend.y), blend.z);
  }

  float fbm4(vec3 p) {
    float total = 0.0;
    float amp = 0.5;
    float freq = 1.0;
    for (int i = 0; i < 4; i++) {
      total += amp * gradNoise3(p * freq);
      freq *= 2.0;
      amp *= 0.5;
    }
    return total;
  }

  void main() {
    vec2 uvCentered = (vUv * 2.0 - 1.0) * 0.8;
    float radius = max(length(uvCentered), 0.0001);
    float spiralAngle = -log2(radius) + uTime * 0.5;
    vec2 swirled = rot2(spiralAngle) * uvCentered;

    vec3 field = vec3(swirled, uTime * 0.1);
    field.x = fbm4(field * uFrequency + uTime * 0.2) + uDistortion;
    field.y = fbm4(field * uFrequency + 1.0 + uTime * 0.15) + uDistortion;
    field.z = fbm4(field * uFrequency + 2.0 + uTime * 0.1) + uDistortion;

    float fieldMag = length(field);
    float mask = clamp((radius - fract(length(field + 0.32)) + 0.1) * 3.0, 0.0, 1.0);
    float coreGlow = 1.0 - smoothstep(0.0, 0.5, radius);

    vec3 radiant = uEmissionColor * fieldMag * uEmissionMultiplier * coreGlow;
    vec3 limeTint = vec3(0.54, 1.0, 0.05);
    vec3 col = mix(radiant * limeTint, vec3(0.0), mask);

    gl_FragColor = vec4(col, 1.0 - mask);
  }
`;

function MetallicFinaleLogo({
  scaleProgressRef,
  scrollVelocityRef,
}: {
  scaleProgressRef: React.MutableRefObject<number>;
  scrollVelocityRef: React.MutableRefObject<number>;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const rotAccRef = useRef(0);
  const geometries = usePhatomEmblemGeometries();

  const materials = useMemo(() => {
    const outerMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#228b22'),
      emissive: new THREE.Color('#072b0c'),
      emissiveIntensity: 0.4,
      roughness: 0.18,
      metalness: 0.88,
      clearcoat: 0.85,
      clearcoatRoughness: 0.1,
    });
    const innerMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#0c1f0e'),
      roughness: 0.24,
      metalness: 0.92,
      clearcoat: 0.6,
    });
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#84e116'),
      emissive: new THREE.Color('#1a3d05'),
      emissiveIntensity: 0.45,
      roughness: 0.15,
      metalness: 0.82,
      clearcoat: 0.9,
    });
    return { outerMat, innerMat, coreMat };
  }, []);

  useEffect(() => {
    return () => {
      materials.outerMat.dispose();
      materials.innerMat.dispose();
      materials.coreMat.dispose();
    };
  }, [materials]);

  useFrame((_, delta) => {
    const grp = groupRef.current;
    if (!grp) return;
    const dt = Math.min(delta, 0.05);
    const s = Math.max(0, (scaleProgressRef.current - 0.8) / 0.2);
    grp.visible = s > 0.001;
    if (!grp.visible) return;
    const targetScale = s * 0.92;
    grp.scale.set(targetScale, targetScale, targetScale);
    const boost = Math.min(Math.abs(scrollVelocityRef.current) * 5, 2);
    rotAccRef.current += dt * (0.55 + boost);
    grp.rotation.y = rotAccRef.current;
    grp.rotation.x = 0.18;
  });

  return (
    <Center>
      <group ref={groupRef} scale={[0, 0, 0]} position={[0, 0, 0]}>
        <mesh geometry={geometries.outerFrame} material={materials.outerMat} />
        <mesh geometry={geometries.innerRing} material={materials.innerMat} />
        <mesh geometry={geometries.monogramP} material={materials.coreMat} />
      </group>
    </Center>
  );
}

function VortexBackdrop({
  scaleProgressRef,
}: {
  scaleProgressRef: React.MutableRefObject<number>;
}) {
  const planeRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uFrequency: { value: 4.0 },
      uDistortion: { value: 1.0 },
      uEmissionColor: { value: new THREE.Color('#afd600') },
      uEmissionMultiplier: { value: 2.0 },
      uTime: { value: 0.0 },
    }),
    []
  );

  useFrame((state) => {
    if (planeRef.current) {
      const s = 3 * Math.min(scaleProgressRef.current / 0.8, 1);
      planeRef.current.visible = s > 0.002;
      if (!planeRef.current.visible) return;
      planeRef.current.scale.set(s, s, 1);
    }
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <mesh ref={planeRef} position={[0, 0, -2]} scale={[0, 0, 1]}>
      <planeGeometry args={[4, 4, 1, 1]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={VORTEX_VERT}
        fragmentShader={VORTEX_FRAG}
        uniforms={uniforms}
        side={THREE.DoubleSide}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}

function CrosshairIcon({ className }: { className: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

const KINETIC_PHRASES = [
  'Engineered to convert',
  'Zero template bloat',
  'Direct with the founder',
  'Motion with restraint',
  'Built to outlast',
];

const STUDIO_INDEX_COLUMNS = [
  {
    code: '01',
    title: 'Teams & Sectors We Build For',
    items: [
      {
        name: 'Local Service & Trades',
        detail: 'High-trust websites with clear service pages, local SEO structure, and direct booking paths.',
      },
      {
        name: 'E-Commerce & Hardware DTC',
        detail: 'Fast product showcases and custom React storefronts built to load cleanly on mobile connections.',
      },
      {
        name: 'Technical Founders & SaaS',
        detail: 'Product launch sites, interactive WebGL storytelling, and crisp component systems that scale.',
      },
      {
        name: 'Architecture & Property',
        detail: 'Editorial project galleries, responsive typography, and restrained scroll choreography.',
      },
    ],
  },
  {
    code: '02',
    title: 'Phatom Engineering Standards',
    items: [
      {
        name: '100% Client-Owned Assets',
        detail: 'Your Git repository, Vercel/cloud hosting, and domain stay under your accounts from day one.',
      },
      {
        name: 'Core Web Vitals Discipline',
        detail: 'Visibility-gated canvases, compressed WebP imagery, and lean semantic HTML for fast paint times.',
      },
      {
        name: 'Targeted Upgrades Available',
        detail: 'Need stronger landing pages or speed fixes without a full rebuild? We scope surgical upgrades cleanly.',
      },
      {
        name: 'Direct 1:1 Founder Delivery',
        detail: 'Zero account managers or handoff telephone—you collaborate directly with Godtime Benson.',
      },
    ],
  },
];

export function FinaleSection() {
  const trackRef = useRef<HTMLDivElement>(null);
  const phraseRefs = useRef<(HTMLHeadingElement | null)[]>([]);
  const brandRef = useRef<HTMLHeadingElement>(null);

  const scaleProgressRef = useRef(0);
  const scrollVelocityRef = useRef(0);
  const [isMobile, setIsMobile] = useState<boolean | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const io = new IntersectionObserver(
      (entries) => {
        setIsVisible(entries[0]?.isIntersecting ?? false);
      },
      { rootMargin: '250px 0px' }
    );
    io.observe(track);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    let splits: (SplitText | null)[] = [];
    let brandSplit: SplitText | null = null;
    let ctx: gsap.Context | null = null;
    let cancelled = false;

    const setup = () => {
      if (cancelled) return;
      ctx = gsap.context(() => {
        splits = phraseRefs.current.map((el) => (el ? new SplitText(el, { type: 'chars' }) : null));

        splits.forEach((sp, idx) => {
          if (!sp) return;
          const chars = sp.chars;
          if (idx === 0) {
            gsap.set(chars, { opacity: 1, y: 0, force3D: true });
          } else {
            gsap.set(chars, { opacity: 0, y: 50, force3D: true });
          }

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: track,
              start: `${idx * 10}% top`,
              end: `${(idx + 1) * 10}% top`,
              scrub: 0.15,
            },
          });

          if (idx > 0) {
            tl.to(
              chars,
              {
                opacity: 1,
                y: 0,
                force3D: true,
                stagger: { each: 0.03, from: 'start' },
                duration: 0.4,
              },
              0
            );
          }

          tl.to(
            chars,
            {
              opacity: 0,
              y: -50,
              force3D: true,
              stagger: { each: 0.03, from: 'start' },
              ease: 'power2.in',
              duration: 0.4,
            },
            idx > 0 ? 0.6 : 0.2
          );
        });

        ScrollTrigger.create({
          trigger: track,
          start: '50% top',
          end: 'bottom bottom',
          scrub: true,
          onUpdate: (self) => {
            scaleProgressRef.current = self.progress;
            scrollVelocityRef.current = self.getVelocity() / 1000;
          },
        });

        if (brandRef.current) {
          brandSplit = new SplitText(brandRef.current, { type: 'chars', mask: 'chars' });
          gsap.set(brandSplit.chars, { opacity: 1, yPercent: 100 });
          gsap.to(brandSplit.chars, {
            opacity: 1,
            yPercent: 0,
            stagger: { each: 0.02, from: 'center' },
            duration: 0.8,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: brandRef.current,
              start: window.innerWidth < 768 ? 'top 100%' : 'top 80%',
              end: 'top 50%',
              toggleActions: 'play none none reverse',
            },
          });
        }
      });
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(setup);
    } else {
      setup();
    }

    return () => {
      cancelled = true;
      splits.forEach((s) => s?.revert());
      brandSplit?.revert();
      ctx?.revert();
    };
  }, []);

  return (
    <section>
      <div className="relative z-[100] mt-[-35vh] pointer-events-none">
        <CurtainTransition variant="black" />
      </div>

      {/* 600vh Sticky Black Stage */}
      <div ref={trackRef} className="h-[600vh] weare w-full bg-black relative">
        <div className="h-screen w-full sticky inset-0 overflow-clip">
          <CrosshairIcon className="absolute top-[3vw] left-[3vw] w-6 h-6 text-white z-50" />
          <CrosshairIcon className="absolute top-[3vw] right-[3vw] w-6 h-6 text-white z-50" />
          <CrosshairIcon className="absolute bottom-[3vw] left-[3vw] w-6 h-6 text-white z-50" />
          <CrosshairIcon className="absolute bottom-[3vw] right-[3vw] w-6 h-6 text-white z-50" />

          {/* 5 Kinetic Typography Statements */}
          <div className="h-screen w-full absolute inset-0 flex justify-center items-center z-10 pointer-events-none">
            {KINETIC_PHRASES.map((phrase, idx) => (
              <h2
                key={phrase}
                ref={(el) => {
                  phraseRefs.current[idx] = el;
                }}
                className="text-[8vw] max-md:text-[12vw] leading-none font-semibold font-display uppercase text-center text-white absolute"
              >
                {phrase}
              </h2>
            ))}
          </div>

          {/* 3D Metallic Phatom Hex-P + Swirling Lime FBM Vortex */}
          {isMobile !== null && (
            <div className="absolute inset-0 pointer-events-none">
              <Canvas
                frameloop={isVisible ? 'always' : 'demand'}
                dpr={[1, 1.5]}
                camera={{ position: [0, 0, 5], fov: 50 }}
                gl={{
                  alpha: true,
                  antialias: true,
                  powerPreference: 'high-performance',
                  toneMapping: THREE.ACESFilmicToneMapping,
                }}
                style={{ position: 'absolute', top: 0, left: 0 }}
              >
                <group scale={isMobile ? 0.55 : 1}>
                  <ambientLight intensity={0.9} />
                  <directionalLight position={[8, 10, 6]} intensity={2.4} color="#ffffff" />
                  <directionalLight position={[-8, -6, 4]} intensity={1.6} color="#bbfd6a" />
                  <pointLight position={[0, 0, 3.5]} intensity={1.8} color="#a6f016" />
                  <Suspense fallback={null}>
                    <MetallicFinaleLogo
                      scaleProgressRef={scaleProgressRef}
                      scrollVelocityRef={scrollVelocityRef}
                    />
                  </Suspense>
                  <VortexBackdrop scaleProgressRef={scaleProgressRef} />
                </group>
              </Canvas>
            </div>
          )}
        </div>
      </div>

      {/* Studio Index & Engineering Standards (Obsidian Architectural Grid) */}
      <div className="w-full bg-black text-white px-[3vw] max-md:px-[6vw] py-[10vh] border-t border-white/10 relative">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-[6vw]">
          {STUDIO_INDEX_COLUMNS.map((col) => (
            <div key={col.code}>
              <div className="flex items-baseline gap-3 pb-4 border-b border-white/15">
                <span className="font-mono text-xs text-lime-400 tracking-widest">
                  [{col.code}]
                </span>
                <h3 className="font-display text-3xl md:text-[2.4vw] leading-none uppercase tracking-wide text-white">
                  {col.title}
                </h3>
              </div>
              <div className="divide-y divide-white/10">
                {col.items.map((item) => (
                  <div
                    key={item.name}
                    className="py-5 grid grid-cols-1 sm:grid-cols-[12rem_1fr] gap-2 sm:gap-6 items-baseline"
                  >
                    <h4 className="font-display text-xl md:text-2xl uppercase tracking-wide text-lime-400">
                      {item.name}
                    </h4>
                    <p className="font-sans text-sm md:text-[0.98vw] text-white/70 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Direct Studio Footer Meta Strip */}
        <div className="mt-14 pt-6 border-t border-white/15 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs font-sans uppercase tracking-[0.16em] text-white/50">
          <span>Phatom Labs — Web Design &amp; Interactive Builds · Founder-Led by Godtime Benson</span>
          <div className="flex flex-wrap items-center gap-6">
            <a
              href="mailto:hello@phatom.dev"
              className="text-white/80 hover:text-lime-400 transition-colors"
            >
              hello@phatom.dev
            </a>
            <a
              href="https://phatom.dev/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/80 hover:text-lime-400 transition-colors"
            >
              phatom.dev
            </a>
            <a
              href="https://app.phatom.dev/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/80 hover:text-lime-400 transition-colors"
            >
              app.phatom.dev
            </a>
            <AppLink href="/contact" className="text-lime-400 hover:text-white transition-colors">
              Start a Fit Call &rarr;
            </AppLink>
          </div>
        </div>
      </div>

      {/* Monumental PHATOM Footer */}
      <footer className="w-full bg-black pb-[12vh] pt-2 max-md:pt-[4vh] overflow-clip relative">
        <p
          ref={brandRef}
          className="text-white text-[29vw] leading-none font-display uppercase text-center select-none"
        >
          Phatom
        </p>
        <CrosshairIcon className="absolute bottom-[3vw] left-[3vw] w-6 h-6 text-white z-50" />
        <CrosshairIcon className="absolute bottom-[3vw] right-[3vw] w-6 h-6 text-white z-50" />
      </footer>
    </section>
  );
}
