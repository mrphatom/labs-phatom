import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Center, Environment, useGLTF, useTexture } from '@react-three/drei';
import gsap from 'gsap';
import { AppLink } from '../context/RouterContext';
import { useLoadingStore } from '../store/useLoadingStore';
import { FallText } from './FallText';
import { RevealText } from './RevealText';
import { ParticleButton } from './ParticleButton';
import { HexGridCanvas } from './HexGridCanvas';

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

        vec3 cellCoord = vSurfaceWorld / 0.15;
        float dotRadial = length(fract(cellCoord) - 0.5);
        float dotMask = 1.0 - smoothstep(0.0, 0.25, dotRadial);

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
  const { scene } = useGLTF('/model/logo_11.glb');
  const [diffuseMap, normalMap] = useTexture([
    '/textures/snow_01_diff_1k.jpg',
    '/textures/sparse_grass_nor_gl_1k.jpg',
  ]);
  const setModelLoaded = useLoadingStore((s) => s.setModelLoaded);
  const { raycaster, camera } = useThree();

  const groupRef = useRef<THREE.Group>(null);
  const meshesRef = useRef<THREE.Object3D[]>([]);
  const materialsRef = useRef<ShockwaveGridMaterial[]>([]);
  const pointerNdcRef = useRef(new THREE.Vector2(0, 0));
  const hoveringRef = useRef(false);
  const hitPointRef = useRef(new THREE.Vector3(0, 0, 0));
  const waveActiveRef = useRef(false);
  const waveProgressRef = useRef(0);
  const glowStrengthRef = useRef(0);
  const smoothVelRef = useRef(0);

  const clonedScene = useMemo(() => scene.clone(true), [scene]);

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

  useEffect(() => {
    const mats: ShockwaveGridMaterial[] = [];
    const meshes: THREE.Object3D[] = [];
    clonedScene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const mat = new ShockwaveGridMaterial({
          color: new THREE.Color('#84cc16'),
          roughness: 0.2,
          metalness: 0.1,
          clearcoat: 0.5,
          clearcoatRoughness: 0.1,
          map: diffuseMap,
          normalMap: normalMap,
        });
        mesh.material = mat;
        mats.push(mat);
        meshes.push(mesh);
      }
    });
    materialsRef.current = mats;
    meshesRef.current = meshes;
    setModelLoaded(true);

    return () => {
      mats.forEach((m) => m.dispose());
    };
  }, [clonedScene, diffuseMap, normalMap, setModelLoaded]);

  useFrame((state, delta) => {
    const grp = groupRef.current;
    if (!grp) return;

    const dt = Math.min(delta, 0.05);
    const rawVel = Math.abs(window.__lenis?.velocity ?? 0);
    smoothVelRef.current += (Math.min(rawVel * 0.08, 3.2) - smoothVelRef.current) * (1 - Math.exp(-8 * dt));
    grp.rotation.z += dt * (0.32 + smoothVelRef.current);

    if (hoveringRef.current && !waveActiveRef.current && meshesRef.current.length > 0) {
      raycaster.setFromCamera(pointerNdcRef.current, camera);
      const hits = raycaster.intersectObjects(meshesRef.current, false);
      if (hits.length > 0) {
        hitPointRef.current.copy(hits[0].point);
        waveProgressRef.current = 0;
        waveActiveRef.current = true;
        glowStrengthRef.current = 1;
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

    for (const mat of materialsRef.current) {
      mat.uniforms.uHitPoint.value.copy(hitPointRef.current);
      mat.uniforms.uGlowStrength.value = glowStrengthRef.current;
      mat.uniforms.uWaveProgress.value = waveProgressRef.current;
      mat.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return <primitive ref={groupRef} object={clonedScene} rotation-x={Math.PI / 2} scale={1.5} />;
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
    text: 'Web Design',
    position:
      'max-md:top-0 max-md:left-0 max-md:-translate-x-1/2 max-md:-translate-y-1/2 md:top-1/2 md:left-0 md:-translate-y-1/2 md:-translate-x-full md:pr-[2vw]',
  },
  {
    text: 'Development',
    position:
      'max-md:top-0 max-md:right-0 max-md:translate-x-1/2 max-md:-translate-y-1/2 md:top-[-15%] md:left-1/2 md:right-auto md:-translate-x-1/2 md:translate-y-0 md:-translate-y-full md:pb-[2vw]',
  },
  {
    text: 'Design Systems',
    position:
      'max-md:bottom-0 max-md:right-0 max-md:translate-x-1/2 max-md:translate-y-1/2 md:top-1/2 md:right-0 md:bottom-auto md:-translate-y-1/2 md:translate-x-full md:pl-[2vw]',
  },
  {
    text: 'E-commerce',
    position:
      'max-md:bottom-0 max-md:left-0 max-md:-translate-x-1/2 max-md:translate-y-1/2 md:bottom-0 md:left-1/2 md:-translate-x-1/2 md:translate-y-full md:pt-[2vw]',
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
            We are <span className="text-lime-400">Good</span> at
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
                className={`absolute ${item.position} max-md:text-[6vw] md:text-[2vw] font-display uppercase font-semibold whitespace-nowrap`}
              >
                <div className="flex items-center">
                  <PulsingDot />
                  <RevealText>
                    <h3>{item.text}</h3>
                  </RevealText>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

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
      {/* Hero viewport */}
      <div className="h-screen relative overflow-y-clip flex items-center">
        <div className="size-[25vh] hidden max-md:block -rotate-180 absolute top-0 right-[-10vw]">
          <HexGridCanvas variant={8} />
        </div>
        <div className="visible max-md:hidden size-[20vw] absolute bottom-0">
          <HexGridCanvas variant={2} />
        </div>

        <div className="w-px h-full absolute top-0 left-1/2 -translate-x-1/2 bg-zinc-500/30" />

        <div className="h-fit w-full flex flex-col-reverse md:flex-row justify-between gap-[5vh] md:gap-0">
          <div className="w-full md:w-1/2">
            <div className="w-1/2 max-md:w-full">
              <RevealText delay={1}>
                <p className="font-sans w-full text-[4vw] max-md:w-[90%] md:text-[1.3vw] font-medium">
                  Founder-led web design studio crafting conversion-focused websites, targeted
                  upgrades, and interactive builds for US &amp; global businesses. Direct with the
                  engineer.
                </p>
              </RevealText>
            </div>
            <AppLink href="/contact">
              <ParticleButton className="mt-[5vh] bg-lime-400 md:mt-[5vh]">
                Book a Fit Call
              </ParticleButton>
            </AppLink>
          </div>

          <div className="w-full md:w-1/2 pl-[3vw] max-md:pl-0 text-[16vw] md:text-[8vw] leading-none font-semibold font-display uppercase">
            <FallText delay={1}>
              <h1>
                Your Business <span className="text-lime-400">Deserves</span> A Website That
                Converts.
              </h1>
            </FallText>
          </div>
        </div>
      </div>

      {/* Services orbital section */}
      <ServicesRingSection />

      {/* Sticky 3D Logo spanning Hero -> Services (pauses GPU loop when offscreen) */}
      <div className="absolute z-[100] inset-0 w-full h-[calc(200vh+30vw)] max-md:h-[200vh] pointer-events-none">
        <div className="h-screen w-full sticky inset-0 flex items-center justify-center">
          <div ref={logoContainerRef} className="size-[60vw] md:size-[30vw] pointer-events-auto">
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
                <directionalLight position={[10, 10, 5]} intensity={1} />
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

useGLTF.preload('/model/logo_11.glb');
