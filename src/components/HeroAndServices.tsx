import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Center, Environment, useTexture } from '@react-three/drei';
import gsap from 'gsap';
import { AppLink } from '../context/RouterContext';
import { useLoadingStore } from '../store/useLoadingStore';
import { FallText } from './FallText';
import { RevealText } from './RevealText';
import { ParticleButton } from './ParticleButton';
import { HexGridCanvas } from './HexGridCanvas';
import { usePhatomEmblemGeometries } from './PhatomEmblem3D';

class ShockwaveGridMaterial extends THREE.MeshPhysicalMaterial {
  uniforms: {
    uHitPoint: { value: THREE.Vector3 };
    uGlowStrength: { value: number };
    uTime: { value: number };
    uWaveProgress: { value: number };
  };

  constructor(params: THREE.MeshPhysicalMaterialParameters = {}) {
    super(params);
    this.uniforms = {
      uHitPoint: { value: new THREE.Vector3(0, 0, 0) },
      uGlowStrength: { value: 0 },
      uTime: { value: 0 },
      uWaveProgress: { value: 0 },
    };
  }

  onBeforeCompile(shader: THREE.WebGLProgramParametersWithUniforms) {
    shader.uniforms.uHitPoint = this.uniforms.uHitPoint;
    shader.uniforms.uGlowStrength = this.uniforms.uGlowStrength;
    shader.uniforms.uTime = this.uniforms.uTime;
    shader.uniforms.uWaveProgress = this.uniforms.uWaveProgress;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vSurfaceWorld;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vSurfaceWorld = (modelMatrix * vec4(position, 1.0)).xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uHitPoint;
        uniform float uGlowStrength;
        uniform float uTime;
        uniform float uWaveProgress;
        varying vec3 vSurfaceWorld;`
      )
      .replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
        float distHit = distance(vSurfaceWorld, uHitPoint);
        float frontPos = uWaveProgress * 5.0;
        float backPos = frontPos - 1.5;
        float leadMask = 1.0 - smoothstep(frontPos - 0.3, frontPos, distHit);
        float trailMask = smoothstep(backPos, backPos + 0.3, distHit);
        float ringMask = leadMask * trailMask * uGlowStrength;

        vec3 cellCoord = vSurfaceWorld / 0.14;
        float dotRadial = length(fract(cellCoord) - 0.5);
        float dotMask = 1.0 - smoothstep(0.0, 0.24, dotRadial);

        vec2 cellUV = fract(cellCoord.xy);
        float hGrid = 1.0 - smoothstep(0.0, 0.03, abs(cellUV.y - 0.5));
        float vGrid = 1.0 - smoothstep(0.0, 0.03, abs(cellUV.x - 0.5));
        float gridOverlay = max(dotMask, max(hGrid, vGrid) * 0.5);

        gl_FragColor.rgb = clamp(gl_FragColor.rgb + vec3(1.0) * gridOverlay * ringMask * 1.5, 0.0, 1.5);`
      );
  }
}

function HDRILoadWatcher() {
  const { scene } = useThree();
  const setHDRILoaded = useLoadingStore((s) => s.setHDRILoaded);
  const notifiedRef = useRef(false);

  useFrame(() => {
    if (scene.environment && !notifiedRef.current) {
      notifiedRef.current = true;
      setHDRILoaded(true);
    }
  });

  return null;
}

function HeroLogoMesh({
  containerRef,
}: {
  containerRef: React.RefObject<HTMLDivElement | null>;
}) {
  const geometries = usePhatomEmblemGeometries();
  const [diffuseMap, normalMap] = useTexture([
    '/textures/snow_01_diff_1k.jpg',
    '/textures/sparse_grass_nor_gl_1k.jpg',
  ]);
  const setModelLoaded = useLoadingStore((s) => s.setModelLoaded);
  const { raycaster, camera } = useThree();

  const groupRef = useRef<THREE.Group>(null);
  const outerMeshRef = useRef<THREE.Mesh>(null);
  const innerMeshRef = useRef<THREE.Mesh>(null);
  const coreMeshRef = useRef<THREE.Mesh>(null);

  const pointerNdcRef = useRef(new THREE.Vector2(0, 0));
  const hoveringRef = useRef(false);
  const hitPointRef = useRef(new THREE.Vector3(0, 0, 0));
  const waveActiveRef = useRef(false);
  const waveProgressRef = useRef(0);
  const glowStrengthRef = useRef(0);
  const smoothVelRef = useRef(0);

  const materials = useMemo(() => {
    diffuseMap.wrapS = diffuseMap.wrapT = THREE.RepeatWrapping;
    normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
    diffuseMap.needsUpdate = true;
    normalMap.needsUpdate = true;

    const frameMat = new ShockwaveGridMaterial({
      color: new THREE.Color('#8cd614'),
      roughness: 0.22,
      metalness: 0.14,
      clearcoat: 0.55,
      clearcoatRoughness: 0.12,
      map: diffuseMap,
      normalMap: normalMap,
      normalScale: new THREE.Vector2(0.65, 0.65),
    });

    const bezelMat = new ShockwaveGridMaterial({
      color: new THREE.Color('#27400d'),
      roughness: 0.18,
      metalness: 0.58,
      clearcoat: 0.75,
      clearcoatRoughness: 0.08,
      normalMap: normalMap,
      normalScale: new THREE.Vector2(0.3, 0.3),
    });

    const coreMat = new ShockwaveGridMaterial({
      color: new THREE.Color('#a6f016'),
      roughness: 0.16,
      metalness: 0.22,
      clearcoat: 0.7,
      clearcoatRoughness: 0.1,
      map: diffuseMap,
      normalMap: normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
    });

    return { frameMat, bezelMat, coreMat, all: [frameMat, bezelMat, coreMat] };
  }, [diffuseMap, normalMap]);

  useEffect(() => {
    setModelLoaded(true);
    return () => {
      materials.all.forEach((m) => m.dispose());
    };
  }, [materials, setModelLoaded]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      pointerNdcRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdcRef.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };
    const onEnter = () => {
      hoveringRef.current = true;
    };
    const onLeave = () => {
      hoveringRef.current = false;
    };
    el.addEventListener('mousemove', onMove, { passive: true });
    el.addEventListener('mouseenter', onEnter);
    el.addEventListener('mouseleave', onLeave);
    return () => {
      el.removeEventListener('mousemove', onMove);
      el.removeEventListener('mouseenter', onEnter);
      el.removeEventListener('mouseleave', onLeave);
    };
  }, [containerRef]);

  useFrame((state, delta) => {
    const grp = groupRef.current;
    if (!grp) return;

    const dt = Math.min(delta, 0.05);
    const rawVel = Math.abs(window.__lenis?.velocity ?? 0);
    smoothVelRef.current +=
      (Math.min(rawVel * 0.08, 3.2) - smoothVelRef.current) * (1 - Math.exp(-8 * dt));
    grp.rotation.y += dt * (0.36 + smoothVelRef.current);
    grp.rotation.x = 0.16 + Math.sin(state.clock.elapsedTime * 0.7) * 0.06;

    if (hoveringRef.current && !waveActiveRef.current) {
      const targets: THREE.Object3D[] = [];
      if (outerMeshRef.current) targets.push(outerMeshRef.current);
      if (innerMeshRef.current) targets.push(innerMeshRef.current);
      if (coreMeshRef.current) targets.push(coreMeshRef.current);
      if (targets.length > 0) {
        raycaster.setFromCamera(pointerNdcRef.current, camera);
        const hits = raycaster.intersectObjects(targets, false);
        if (hits.length > 0) {
          hitPointRef.current.copy(hits[0].point);
          waveProgressRef.current = 0;
          waveActiveRef.current = true;
          glowStrengthRef.current = 1;
        }
      }
    }

    if (waveActiveRef.current) {
      waveProgressRef.current += dt * 0.75;
      if (waveProgressRef.current >= 1.5) {
        waveActiveRef.current = false;
        waveProgressRef.current = 0;
        glowStrengthRef.current = 0;
      }
    }

    for (const mat of materials.all) {
      mat.uniforms.uHitPoint.value.copy(hitPointRef.current);
      mat.uniforms.uGlowStrength.value = glowStrengthRef.current;
      mat.uniforms.uWaveProgress.value = waveProgressRef.current;
      mat.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <group ref={groupRef} scale={0.96}>
      <mesh ref={outerMeshRef} geometry={geometries.outerFrame} material={materials.frameMat} />
      <mesh ref={innerMeshRef} geometry={geometries.innerRing} material={materials.bezelMat} />
      <mesh ref={coreMeshRef} geometry={geometries.monogramP} material={materials.coreMat} />
    </group>
  );
}

function PulsingDot() {
  return (
    <span className="relative inline-flex items-center justify-center mr-2">
      <span className="absolute size-3 max-md:size-2 rounded-full bg-lime-400 animate-ping opacity-75" />
      <span className="relative size-2 max-md:size-1.5 rounded-full bg-lime-400" />
    </span>
  );
}

const SERVICE_LABELS = [
  {
    text: 'Conversion Sites',
    note: 'Lead-capture landing & service pages',
    position:
      'max-md:top-0 max-md:left-0 max-md:-translate-x-1/2 max-md:-translate-y-1/2 md:top-1/2 md:left-0 md:-translate-y-1/2 md:-translate-x-full md:pr-[2.2vw]',
    align: 'md:items-end md:text-right',
  },
  {
    text: 'React & WebGL',
    note: '60fps motion, 3D & TypeScript builds',
    position:
      'max-md:top-0 max-md:right-0 max-md:translate-x-1/2 max-md:-translate-y-1/2 md:top-[-18%] md:left-1/2 md:right-auto md:-translate-x-1/2 md:translate-y-0 md:-translate-y-full md:pb-[2.4vw]',
    align: 'md:items-center md:text-center',
  },
  {
    text: 'Design Systems',
    note: 'Reusable tokens & UI component kits',
    position:
      'max-md:bottom-0 max-md:right-0 max-md:translate-x-1/2 max-md:translate-y-1/2 md:top-1/2 md:right-0 md:bottom-auto md:-translate-y-1/2 md:translate-x-full md:pl-[2.2vw]',
    align: 'md:items-start md:text-left',
  },
  {
    text: 'Storefronts',
    note: 'Fast headless & custom e-commerce',
    position:
      'max-md:bottom-0 max-md:left-0 max-md:-translate-x-1/2 max-md:translate-y-1/2 md:bottom-[2%] md:left-1/2 md:-translate-x-1/2 md:translate-y-full md:pt-[1.4vw]',
    align: 'md:items-center md:text-center',
  },
];

function ServicesRingSection() {
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ring = ringRef.current;
    if (!ring) return;
    const tl = gsap.timeline({ repeat: -1 });
    tl.to(ring, { rotation: '+=90', duration: 2, ease: 'none', force3D: true })
      .to(ring, { duration: 2 })
      .to(ring, { rotation: '+=90', duration: 2, ease: 'none', force3D: true })
      .to(ring, { duration: 2 })
      .to(ring, { rotation: '+=90', duration: 2, ease: 'none', force3D: true })
      .to(ring, { duration: 2 })
      .to(ring, { rotation: '+=90', duration: 2, ease: 'none', force3D: true })
      .to(ring, { duration: 2 });

    return () => {
      tl.kill();
    };
  }, []);

  const tickAngles = useMemo(() => Array.from({ length: 12 }, (_, i) => i * 30 - 90), []);

  return (
    <section className="overflow-y-clip relative w-full flex flex-col items-center justify-between">
      <div
        id="services"
        className="h-[20vh] md:h-[30vw] flex items-center justify-center w-full"
      >
        <FallText>
          <h2 className="text-[16vw] relative z-10 md:text-[10vw] leading-none font-semibold font-display uppercase text-center">
            WHAT WE <span className="text-lime-400">ENGINEER</span>
          </h2>
        </FallText>
      </div>

      <div className="max-md:h-[60vh] relative md:h-screen w-full flex items-center justify-center">
        <div className="visible max-md:hidden size-[20vw] absolute right-[3vw] top-[-10vw]">
          <HexGridCanvas variant={3} />
        </div>

        <div className="w-[150vw] h-px absolute top-1/2 -translate-y-1/2 left-[-10%] bg-zinc-500/30" />
        <div className="h-[300vh] w-px absolute top-[-70%] left-1/2 -translate-x-1/2 bg-zinc-500/30" />

        <div className="relative max-md:size-[60vw] md:size-[35vw] mx-auto flex items-center justify-center">
          <div
            ref={ringRef}
            className="absolute inset-0 rounded-full border-2 border-lime-400 border-dashed flex items-center justify-center will-change-transform"
          >
            {tickAngles.map((deg, idx) => (
              <div
                key={idx}
                className="absolute"
                style={{
                  transform: `rotate(${deg}deg)`,
                  width: '36vw',
                  height: '2px',
                  transformOrigin: 'center',
                }}
              >
                <div className="absolute right-0 max-md:w-[2.5vw] md:w-[1.5vw] h-full bg-lime-400" />
              </div>
            ))}
          </div>

          <div className="absolute inset-0">
            {SERVICE_LABELS.map((item) => (
              <div
                key={item.text}
                className={`absolute ${item.position} flex flex-col ${item.align} whitespace-nowrap`}
              >
                <div className="flex items-center max-md:text-[5.6vw] md:text-[2vw] font-display uppercase font-semibold">
                  <PulsingDot />
                  <RevealText>
                    <h3>{item.text}</h3>
                  </RevealText>
                </div>
                <p className="hidden md:block text-[0.88vw] font-sans text-zinc-600 font-medium mt-0.5">
                  {item.note}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const STUDIO_METRICS = [
  { value: '60FPS', label: 'Motion & WebGL' },
  { value: '100%', label: 'Client-Owned Code' },
  { value: '1:1', label: 'Direct With Founder' },
];

export function HeroAndServices() {
  const sectionRef = useRef<HTMLElement>(null);
  const logoContainerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        setIsVisible(entries[0]?.isIntersecting ?? false);
      },
      { rootMargin: '250px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={sectionRef} className="relative overflow-clip w-full px-[3vw] max-md:px-[6vw]">
      {/* Architectural Top Masthead */}
      <header className="absolute top-0 left-0 right-0 z-20 px-[3vw] max-md:px-[5vw] py-4 md:py-5 flex items-center justify-between gap-3 border-b border-zinc-500/20">
        <div className="flex items-center gap-2.5 shrink-0">
          <span className="font-display text-lg md:text-xl tracking-wider uppercase font-semibold text-black whitespace-nowrap">
            PHATOM LABS
          </span>
          <span className="hidden md:inline text-xs font-sans uppercase tracking-[0.18em] text-zinc-500">
            // Web Design &amp; Interactive Engineering
          </span>
        </div>
        <div className="flex items-center gap-2 text-[10px] md:text-xs font-sans uppercase tracking-[0.12em] md:tracking-[0.14em] text-zinc-700 font-medium whitespace-nowrap">
          <span className="relative inline-flex size-2 shrink-0">
            <span className="absolute inset-0 rounded-full bg-lime-400 animate-ping opacity-75" />
            <span className="relative rounded-full size-2 bg-lime-600" />
          </span>
          <span className="hidden sm:inline">Accepting New Builds · US &amp; Global</span>
          <span className="sm:hidden">Open For Builds · US &amp; Global</span>
        </div>
      </header>

      {/* Hero viewport */}
      <div className="h-screen relative overflow-y-clip flex items-center">
        <div className="size-[25vh] hidden max-md:block -rotate-180 absolute top-0 right-[-10vw]">
          <HexGridCanvas variant={8} />
        </div>
        <div className="visible max-md:hidden size-[20vw] absolute bottom-0">
          <HexGridCanvas variant={2} />
        </div>

        <div className="w-px h-full absolute top-0 left-1/2 -translate-x-1/2 bg-zinc-500/30" />

        <div className="w-full flex flex-col-reverse md:flex-row justify-between max-md:h-full max-md:pt-[9vh] max-md:pb-[12vh] md:h-fit md:items-center gap-0">
          <div className="w-full md:w-1/2 md:pr-[6vw]">
            <div className="w-[74%] max-md:w-full">
              <RevealText delay={1}>
                <p className="font-sans w-full text-[3.8vw] max-md:w-full md:text-[1.22vw] font-medium leading-snug text-zinc-900">
                  Phatom Labs is a founder-led web design studio building fast, conversion-focused
                  websites, targeted upgrades, and interactive React &amp; WebGL builds for US and
                  global teams.
                </p>
              </RevealText>
            </div>
            <AppLink href="/contact">
              <ParticleButton className="mt-[2.5vh] md:mt-[4vh] bg-lime-400">
                Start a Fit Call
              </ParticleButton>
            </AppLink>

            {/* Compact Hairline Proof Strip */}
            <div className="mt-[2.5vh] md:mt-[4vh] pt-3 md:pt-4 border-t border-zinc-500/25 w-[74%] max-md:w-full grid grid-cols-3 gap-4">
              {STUDIO_METRICS.map((m) => (
                <div key={m.label}>
                  <p className="font-display text-lg md:text-[1.6vw] leading-none text-black">
                    {m.value}
                  </p>
                  <p className="font-sans text-[10px] md:text-[0.78vw] uppercase tracking-wider text-zinc-600 mt-1">
                    {m.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="w-full md:w-1/2 md:pl-[7vw] max-md:pl-0 text-[13vw] md:text-[7.2vw] leading-[0.94] font-semibold font-display uppercase">
            <FallText delay={1}>
              <h1>
                Sharp Websites <span className="text-lime-400">Engineered</span> To Win Clients.
              </h1>
            </FallText>
          </div>
        </div>
      </div>

      {/* Services orbital section */}
      <ServicesRingSection />

      {/* Sticky 3D Phatom Hex-P Emblem spanning Hero -> Services */}
      <div className="absolute z-[100] inset-0 w-full h-[calc(200vh+30vw)] max-md:h-[200vh] pointer-events-none">
        <div className="h-screen w-full sticky inset-0 flex items-center justify-center max-md:-translate-y-[4vh]">
          <div ref={logoContainerRef} className="size-[44vw] md:size-[26vw] pointer-events-auto">
            <Canvas
              className="z-[100]"
              frameloop={isVisible ? 'always' : 'demand'}
              dpr={[1, 1.5]}
              camera={{ position: [0, 0, 5], fov: 45 }}
              gl={{
                alpha: true,
                antialias: true,
                powerPreference: 'high-performance',
                toneMapping: THREE.ACESFilmicToneMapping,
              }}
            >
              <Suspense fallback={null}>
                <Environment files="/hdri/brown_photostudio_02_1k.hdr" />
                <HDRILoadWatcher />
                <directionalLight position={[10, 10, 5]} intensity={1.15} />
                <directionalLight position={[-8, -6, 4]} intensity={0.45} color="#bbfd6a" />
                <Center>
                  <HeroLogoMesh containerRef={logoContainerRef} />
                </Center>
              </Suspense>
            </Canvas>
          </div>
        </div>
      </div>
    </section>
  );
}
