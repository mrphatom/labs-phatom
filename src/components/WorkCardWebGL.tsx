import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const WORK_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const WORK_FRAG = /* glsl */ `
  uniform sampler2D uTexture;
  uniform sampler2D uDepthMap;
  uniform vec2 uMouse;
  uniform float uStrength;
  uniform vec2 uResolution;
  uniform float uBorderRadius;
  uniform float uReveal;
  uniform vec2 uTextureResolution;
  uniform float uEnterBlur;
  varying vec2 vUv;

  vec2 coverUv(vec2 uv, vec2 texRes, vec2 planeRes) {
    vec2 ratio = planeRes / max(texRes, vec2(1.0));
    float sc = max(ratio.x, ratio.y);
    vec2 fitted = texRes * sc;
    vec2 shift = (planeRes - fitted) * 0.5;
    return (uv * planeRes - shift) / fitted;
  }

  float sdRoundedRect(vec2 p, vec2 halfExtents, float radius) {
    vec2 d = abs(p) - halfExtents + radius;
    return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)) - radius;
  }

  vec4 hexCell(vec2 coord) {
    vec2 stepSize = vec2(1.0, 1.7320508);
    vec2 scaled = coord * 2.0;
    vec2 gridA = mod(scaled, stepSize) - stepSize * 0.5;
    vec2 gridB = mod(scaled + stepSize * 0.5, stepSize) - stepSize * 0.5;
    vec2 local = dot(gridA, gridA) < dot(gridB, gridB) ? gridA : gridB;
    return vec4(local, scaled - local);
  }

  float cellNoise(vec2 id) {
    return fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    vec2 px = vUv * uResolution;
    vec2 halfRes = uResolution * 0.5;
    if (sdRoundedRect(px - halfRes, halfRes, uBorderRadius) > 0.0) {
      discard;
    }

    vec2 centered = vUv - 0.5;
    centered.x *= uResolution.x / max(uResolution.y, 1.0);
    float hexDensity = 3.0;
    vec4 hData = hexCell(centered * hexDensity);
    float radialDist = length((hData.zw / hexDensity) * 0.5);
    float threshold = radialDist + cellNoise(hData.zw) * 0.2;
    float revealMask = step(threshold, uReveal * 1.5);
    if (revealMask < 0.01) {
      discard;
    }

    vec2 baseUv = coverUv(vUv, uTextureResolution, uResolution);
    float invDepth = 1.0 - texture2D(uDepthMap, baseUv).r;
    vec2 safeMin = vec2(uStrength);
    vec2 safeMax = vec2(1.0 - uStrength);
    vec2 displacedUv = clamp(baseUv + uMouse * invDepth * uStrength, safeMin, safeMax);

    vec4 finalColor = vec4(0.0);
    if (uEnterBlur > 0.01) {
      const int TAPS = 10;
      float weightSum = 0.0;
      vec2 radialDir = displacedUv - vec2(0.5);
      for (int i = 0; i < TAPS; i++) {
        float frac = float(i) / float(TAPS - 1);
        vec2 tapUv = clamp(displacedUv - radialDir * frac * (uEnterBlur * 0.15), safeMin, safeMax);
        float w = 1.0 - frac * 0.5;
        finalColor += texture2D(uTexture, tapUv) * w;
        weightSum += w;
      }
      finalColor /= weightSum;
    } else {
      finalColor = texture2D(uTexture, displacedUv);
    }

    finalColor.a *= revealMask;
    gl_FragColor = finalColor;
  }
`;

function DepthParallaxPlane({
  src,
  depthMap,
  containerRef,
  inView,
  dims,
}: {
  src: string;
  depthMap: string;
  containerRef: React.RefObject<HTMLDivElement | null>;
  inView: boolean;
  dims: { w: number; h: number };
}) {
  const [tex, dep] = useTexture([src, depthMap]);
  const { invalidate } = useThree();
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const currentMouse = useRef({ x: 0, y: 0 });
  const targetMouse = useRef({ x: 0, y: 0 });
  const revealVal = useRef(0);
  const revealedStarted = useRef(false);
  const blurPulse = useRef(0);
  const hoveredOnce = useRef(false);

  useEffect(() => {
    [tex, dep].forEach((t) => {
      t.wrapS = THREE.ClampToEdgeWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.minFilter = THREE.LinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.needsUpdate = true;
    });
    invalidate();
  }, [tex, dep, invalidate]);

  useEffect(() => {
    if (inView) {
      revealedStarted.current = true;
      invalidate();
    }
  }, [inView, invalidate]);

  useEffect(() => {
    if (matRef.current) {
      matRef.current.uniforms.uResolution.value.set(Math.max(dims.w, 1), Math.max(dims.h, 1));
      matRef.current.uniforms.uBorderRadius.value = Math.min(dims.w, dims.h) * 0.04;
      invalidate();
    }
  }, [dims, invalidate]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onMove = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      targetMouse.current.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      targetMouse.current.y = -((e.clientY - r.top) / r.height) * 2 + 1;
      invalidate();
    };
    const onEnter = () => {
      if (!hoveredOnce.current) {
        hoveredOnce.current = true;
        blurPulse.current = 1;
        invalidate();
      }
    };
    const onLeave = () => {
      targetMouse.current.x = 0;
      targetMouse.current.y = 0;
      hoveredOnce.current = false;
      invalidate();
    };
    el.addEventListener('mousemove', onMove, { passive: true });
    el.addEventListener('mouseenter', onEnter);
    el.addEventListener('mouseleave', onLeave);
    return () => {
      el.removeEventListener('mousemove', onMove);
      el.removeEventListener('mouseenter', onEnter);
      el.removeEventListener('mouseleave', onLeave);
    };
  }, [containerRef, invalidate]);

  const uniforms = useMemo(() => {
    const img = tex.image as { width?: number; height?: number } | undefined;
    return {
      uTexture: { value: tex },
      uDepthMap: { value: dep },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uStrength: { value: 0.02 },
      uResolution: { value: new THREE.Vector2(Math.max(dims.w, 1), Math.max(dims.h, 1)) },
      uBorderRadius: { value: Math.min(dims.w, dims.h) * 0.04 },
      uReveal: { value: 0 },
      uTextureResolution: {
        value: new THREE.Vector2(img?.width || 1280, img?.height || 800),
      },
      uEnterBlur: { value: 0 },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tex, dep]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const damp = 1 - Math.exp(-8 * dt);

    const dx = targetMouse.current.x - currentMouse.current.x;
    const dy = targetMouse.current.y - currentMouse.current.y;
    currentMouse.current.x += dx * damp;
    currentMouse.current.y += dy * damp;

    if (blurPulse.current > 0) {
      blurPulse.current = Math.max(0, blurPulse.current - 3 * dt);
    }
    if (revealedStarted.current && revealVal.current < 1) {
      revealVal.current = Math.min(1, revealVal.current + 0.7 * dt);
    }

    if (matRef.current) {
      matRef.current.uniforms.uMouse.value.set(currentMouse.current.x, currentMouse.current.y);
      matRef.current.uniforms.uReveal.value = revealVal.current;
      matRef.current.uniforms.uEnterBlur.value = blurPulse.current;
    }

    // Keep rendering smoothly ONLY while revealing, blur-pulsing, or pointer-lerping
    const stillAnimating =
      (revealedStarted.current && revealVal.current < 1) ||
      blurPulse.current > 0.001 ||
      Math.abs(dx) > 0.0005 ||
      Math.abs(dy) > 0.0005;

    if (stillAnimating) {
      invalidate();
    }
  });

  return (
    <mesh>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={WORK_VERT}
        fragmentShader={WORK_FRAG}
        uniforms={uniforms}
        transparent
      />
    </mesh>
  );
}

interface WorkCardWebGLProps {
  src: string;
  depthMap: string;
  alt: string;
  className?: string;
}

export function WorkCardWebGL({ src, depthMap, alt, className = '' }: WorkCardWebGLProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const mobileTilesRef = useRef<(HTMLDivElement | null)[]>([]);
  const mobileRevealedRef = useRef(false);

  const [isMobile, setIsMobile] = useState(false);
  const [inView, setInView] = useState(false);
  const [dims, setDims] = useState({ w: 600, h: 400 });

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;

    const updateDims = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setDims({ w: r.width, h: r.height });
      }
    };
    updateDims();

    const ro = new ResizeObserver(updateDims);
    ro.observe(el);

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
        }
      },
      { threshold: 0.15 }
    );
    io.observe(el);

    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!isMobile || !wrapRef.current || mobileRevealedRef.current) return;
    const ctx = gsap.context(() => {
      const tiles = mobileTilesRef.current.filter(Boolean) as HTMLDivElement[];
      if (tiles.length === 0) return;
      gsap.set(tiles, { scale: 0, opacity: 0, force3D: true });
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.to(tiles, {
          scale: 1,
          opacity: 1,
          duration: 0.6,
          force3D: true,
          stagger: { amount: 0.4, from: 'random' },
          ease: 'power2.out',
          scrollTrigger: {
            trigger: wrapRef.current,
            start: 'top 80%',
            once: true,
            onEnter: () => {
              mobileRevealedRef.current = true;
            },
          },
        });
      });
      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.set(tiles, { scale: 1, opacity: 0 });
        gsap.to(tiles, {
          opacity: 1,
          duration: 0.5,
          scrollTrigger: {
            trigger: wrapRef.current,
            start: 'top 80%',
            once: true,
            onEnter: () => {
              mobileRevealedRef.current = true;
            },
          },
        });
      });
      return () => mm.revert();
    }, wrapRef);
    return () => ctx.revert();
  }, [isMobile]);

  if (isMobile) {
    return (
      <div ref={wrapRef} className={`${className} relative overflow-hidden`}>
        <div
          className="absolute inset-0 w-full h-full"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gridTemplateRows: 'repeat(3, 1fr)',
          }}
        >
          {Array.from({ length: 9 }).map((_, idx) => {
            const row = Math.floor(idx / 3);
            const col = idx % 3;
            return (
              <div
                key={idx}
                ref={(el) => {
                  mobileTilesRef.current[idx] = el;
                }}
                className="relative overflow-hidden w-full h-full"
              >
                <div
                  className="absolute"
                  style={{
                    width: '300%',
                    height: '300%',
                    left: `-${col * 100}%`,
                    top: `-${row * 100}%`,
                  }}
                >
                  <img src={src} alt={idx === 0 ? alt : ''} className="w-full h-full object-cover" />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div ref={wrapRef} className={`${className} relative w-full h-full overflow-hidden`}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        className="w-full h-full object-cover opacity-0 pointer-events-none select-none"
      />
      <div className="absolute inset-0 w-full h-full">
        <Canvas
          frameloop="demand"
          dpr={[1, 1.5]}
          orthographic
          gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
          style={{ width: '100%', height: '100%', display: 'block' }}
        >
          <Suspense fallback={null}>
            <DepthParallaxPlane
              src={src}
              depthMap={depthMap}
              containerRef={wrapRef}
              inView={inView}
              dims={dims}
            />
          </Suspense>
        </Canvas>
      </div>
    </div>
  );
}
