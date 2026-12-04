import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Draggable } from 'gsap/Draggable';
import { AppLink } from '../context/RouterContext';
import { FallText } from './FallText';
import { RevealText } from './RevealText';
import { ParticleButton } from './ParticleButton';
import { HexGridCanvas } from './HexGridCanvas';

gsap.registerPlugin(ScrollTrigger, Draggable);

interface ProcessNode {
  id: number;
  heading: string;
  content: string[];
  bgColor: string;
  textColor: string;
  gridArea: string;
}

const PROCESS_NODES: ProcessNode[] = [
  {
    id: 1,
    heading: '01 · Audit',
    content: ['• Funnel & UX Teardown', '• Core Web Vitals Check', '• Clear Scope Targets'],
    bgColor: 'bg-[#BBFD6A]',
    textColor: 'text-[#0e100d]',
    gridArea: 'card1',
  },
  {
    id: 2,
    heading: '02 · Blueprint',
    content: ['• Information Architecture', '• Conversion Wireframes', '• Art Direction System'],
    bgColor: 'bg-[#0e100d]',
    textColor: 'text-[#BBFD6A]',
    gridArea: 'card2',
  },
  {
    id: 3,
    heading: '03 · Prototype',
    content: ['• Interactive UI Flows', '• Fixed Milestones', '• Written Sign-off'],
    bgColor: 'bg-[#BBFD6A]',
    textColor: 'text-[#0e100d]',
    gridArea: 'card3',
  },
  {
    id: 4,
    heading: '04 · Engineer',
    content: ['• React & TypeScript', '• 60fps Motion & WebGL', '• Semantic SEO Markup'],
    bgColor: 'bg-[#0e100d]',
    textColor: 'text-white',
    gridArea: 'card4',
  },
  {
    id: 5,
    heading: '05 · Ship',
    content: ['• Cross-Device QA', '• Client-Owned Hosting', '• Clean DNS Rollout'],
    bgColor: 'bg-[#BBFD6A]',
    textColor: 'text-[#0e100d]',
    gridArea: 'card5',
  },
  {
    id: 6,
    heading: '06 · Optimize',
    content: ['• Lead Event Tracking', '• Speed Tuning', '• Surgical Iterations'],
    bgColor: 'bg-[#0e100d]',
    textColor: 'text-[#BBFD6A]',
    gridArea: 'card6',
  },
];

interface EdgeDef {
  from: number;
  to: number;
}

const DESKTOP_EDGES: EdgeDef[] = [
  { from: 1, to: 2 },
  { from: 1, to: 3 },
  { from: 1, to: 4 },
  { from: 2, to: 3 },
  { from: 3, to: 4 },
  { from: 2, to: 5 },
  { from: 3, to: 5 },
  { from: 4, to: 5 },
  { from: 5, to: 6 },
];

const COMPACT_EDGES: EdgeDef[] = [
  { from: 1, to: 2 },
  { from: 1, to: 4 },
  { from: 2, to: 3 },
  { from: 4, to: 3 },
  { from: 3, to: 5 },
  { from: 5, to: 6 },
];

interface NodeRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

function ProcessGraph() {
  const [vw, setVw] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [isTablet, setIsTablet] = useState(false);

  const stageRef = useRef<HTMLElement>(null);
  const cardRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const draggablesRef = useRef<Draggable[]>([]);

  const [revealedCards, setRevealedCards] = useState<number[]>([]);
  const [revealedEdges, setRevealedEdges] = useState<number[]>([]);
  const [inView, setInView] = useState(false);
  const [rects, setRects] = useState<Record<number, NodeRect>>({});

  useEffect(() => {
    const updateSize = () => {
      const w = window.innerWidth;
      setVw(w);
      setIsMobile(w < 640);
      setIsTablet(w >= 640 && w < 1024);
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  const isCompact = isMobile || isTablet;
  const edges = isCompact ? COMPACT_EDGES : DESKTOP_EDGES;

  const measureRafRef = useRef<number | null>(null);

  const measureRects = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const stageBox = stage.getBoundingClientRect();
    const next: Record<number, NodeRect> = {};
    for (const node of PROCESS_NODES) {
      const el = cardRefs.current[node.id];
      if (el) {
        const b = el.getBoundingClientRect();
        next[node.id] = {
          x: b.left - stageBox.left + b.width / 2,
          y: b.top - stageBox.top + b.height / 2,
          width: b.width,
          height: b.height,
        };
      }
    }
    setRects(next);
  }, []);

  const scheduleMeasureRects = useCallback(() => {
    if (measureRafRef.current !== null) return;
    measureRafRef.current = requestAnimationFrame(() => {
      measureRafRef.current = null;
      measureRects();
    });
  }, [measureRects]);

  useEffect(() => {
    if (vw === 0 || !stageRef.current) return;
    const trigger = ScrollTrigger.create({
      trigger: stageRef.current,
      start: 'top 80%',
      once: true,
      onEnter: () => setInView(true),
    });
    return () => trigger.kill();
  }, [vw]);

  useEffect(() => {
    if (!inView) return;
    const timers: number[] = [];
    PROCESS_NODES.forEach((n, idx) => {
      timers.push(
        window.setTimeout(() => {
          setRevealedCards((prev) => (prev.includes(n.id) ? prev : [...prev, n.id]));
        }, idx * 250)
      );
    });
    edges.forEach((_, idx) => {
      timers.push(
        window.setTimeout(() => {
          setRevealedEdges((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
        }, idx * 320)
      );
    });
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [inView, edges]);

  const initDraggables = useCallback(() => {
    draggablesRef.current.forEach((d) => d.kill());
    draggablesRef.current = [];
    if (!stageRef.current) return;

    for (const node of PROCESS_NODES) {
      const card = cardRefs.current[node.id];
      const wrapper = card?.parentElement;
      if (wrapper) {
        const [inst] = Draggable.create(wrapper, {
          type: 'x,y',
          bounds: stageRef.current,
          onDrag: () => scheduleMeasureRects(),
          onDragEnd: () => measureRects(),
        });
        draggablesRef.current.push(inst);
      }
    }
  }, [measureRects, scheduleMeasureRects]);

  useEffect(() => {
    if (vw === 0) return;
    initDraggables();
    return () => {
      draggablesRef.current.forEach((d) => d.kill());
      draggablesRef.current = [];
    };
  }, [vw, isCompact, initDraggables]);

  useEffect(() => {
    measureRects();
    window.addEventListener('resize', measureRects);
    const t = window.setTimeout(measureRects, 120);
    return () => {
      window.removeEventListener('resize', measureRects);
      window.clearTimeout(t);
    };
  }, [vw, isCompact, measureRects]);

  const getAnchor = (nodeId: number, isSource: boolean, otherId: number) => {
    const r = rects[nodeId];
    if (!r || !rects[otherId]) return { x: 0, y: 0 };
    const hw = r.width / 2;
    const hh = r.height / 2;
    const inset = isCompact ? 8 : 12;

    if (isCompact) {
      if (nodeId === 1) {
        if (otherId === 2) return { x: r.x - hw + inset, y: r.y + hh - inset };
        if (otherId === 4) return { x: r.x + hw - inset, y: r.y + hh - inset };
      }
      if (nodeId === 2 || nodeId === 4 || nodeId === 3 || nodeId === 5) {
        return isSource
          ? { x: r.x, y: r.y + hh - inset }
          : { x: r.x, y: r.y - hh + inset };
      }
      if (nodeId === 6) return { x: r.x, y: r.y - hh + inset };
      return { x: r.x, y: r.y };
    }

    if (nodeId === 1) return { x: r.x + hw - inset, y: r.y };
    if (isSource && nodeId === 2 && otherId === 3) return { x: r.x, y: r.y + hh - inset };
    if (!isSource && nodeId === 3 && otherId === 2) return { x: r.x, y: r.y - hh + inset };
    if (isSource && nodeId === 3 && otherId === 4) return { x: r.x, y: r.y + hh - inset };
    if (!isSource && nodeId === 4 && otherId === 3) return { x: r.x, y: r.y - hh + inset };
    if (!isSource && (nodeId === 2 || nodeId === 3 || nodeId === 4) && otherId === 1) {
      return { x: r.x - hw + inset, y: r.y };
    }
    if (isSource && (nodeId === 2 || nodeId === 3 || nodeId === 4) && otherId === 5) {
      return { x: r.x + hw - inset, y: r.y };
    }
    if (!isSource && nodeId === 5) return { x: r.x - hw + inset, y: r.y };
    if (isSource && nodeId === 5) return { x: r.x + hw - inset, y: r.y };
    if (!isSource && nodeId === 6) return { x: r.x - hw + inset, y: r.y };
    return { x: r.x, y: r.y };
  };

  const handleRearrange = () => {
    const tl = gsap.timeline({
      onUpdate: () => scheduleMeasureRects(),
      onComplete: () => {
        initDraggables();
        measureRects();
      },
    });
    for (const node of PROCESS_NODES) {
      const wrapper = cardRefs.current[node.id]?.parentElement;
      if (wrapper) {
        tl.to(wrapper, { x: 0, y: 0, duration: 0.6, ease: 'power2.out' }, 0);
      }
    }
  };

  const cardWidth = isMobile
    ? 'clamp(130px, 40vw, 160px)'
    : isTablet
      ? 'clamp(140px, 22vw, 180px)'
      : 'fit-content';

  const rowGap = isMobile
    ? 'clamp(12px, 3vw, 20px)'
    : isTablet
      ? 'clamp(16px, 3vw, 24px)'
      : 'clamp(24px, 4vw, 48px)';

  const colGap = isMobile
    ? 'clamp(16px, 6vw, 32px)'
    : isTablet
      ? 'clamp(20px, 5vw, 40px)'
      : 'clamp(24px, 4vw, 48px)';

  const renderCard = (node: ProcessNode, area?: string) => {
    const visible = revealedCards.includes(node.id);
    return (
      <div
        key={node.id}
        className="flex flex-col items-start justify-self-center self-center"
        style={{
          gridArea: isCompact ? undefined : area,
          transition: 'opacity 0.8s ease-in-out',
          opacity: visible ? 1 : 0,
          zIndex: 20,
          position: 'relative',
        }}
      >
        <h3
          className="font-semibold font-display tracking-wider text-[#1b1b1b] mb-2 uppercase"
          style={{
            fontSize: isMobile
              ? 'clamp(14px, 3.5vw, 18px)'
              : isTablet
                ? 'clamp(16px, 2.2vw, 20px)'
                : 'clamp(18px, 1.5vw, 24px)',
          }}
        >
          {node.heading}
        </h3>
        <div
          ref={(el) => {
            cardRefs.current[node.id] = el;
          }}
          className={`${node.bgColor} processcard rounded-xl shadow-lg cursor-move flex flex-col items-start justify-center font-semibold select-none border border-zinc-200 ${node.textColor}`}
          style={{
            width: cardWidth,
            height: 'auto',
            padding: isMobile
              ? 'clamp(10px, 3vw, 14px)'
              : isTablet
                ? 'clamp(14px, 2.5vw, 20px)'
                : 'clamp(20px, 3vw, 40px)',
            touchAction: 'none',
            position: 'relative',
            whiteSpace: 'nowrap',
          }}
        >
          {node.content.map((line) => (
            <div
              key={line}
              className="w-full font-sans"
              style={{
                fontSize: isMobile
                  ? 'clamp(10px, 2.8vw, 13px)'
                  : isTablet
                    ? 'clamp(11px, 1.8vw, 14px)'
                    : 'clamp(12px, 1.1vw, 16px)',
              }}
            >
              {line}
            </div>
          ))}
        </div>
      </div>
    );
  };

  if (vw === 0) {
    return <section className="w-full min-h-screen relative bg-[#eceee7]" />;
  }

  return (
    <section
      ref={stageRef}
      className="w-full min-h-screen relative overflow-x-clip bg-[#eceee7] py-8 flex items-center justify-center"
      style={{
        minHeight: isCompact ? 'auto' : '100vh',
        paddingTop: isCompact ? 'clamp(40px, 8vh, 80px)' : '0',
        paddingBottom: isCompact ? 'clamp(80px, 15vh, 120px)' : '0',
      }}
    >
      <div className="hidden lg:block size-[20vw] absolute right-[3vw] -bottom-[4vw]">
        <HexGridCanvas variant={6} />
      </div>

      {/* Live SVG Shimmer Connectors */}
      {edges.map((edge, idx) => {
        const p1 = getAnchor(edge.from, true, edge.to);
        const p2 = getAnchor(edge.to, false, edge.from);
        if (p1.x === 0 && p1.y === 0) return null;

        const minX = Math.min(p1.x, p2.x) - 10;
        const minY = Math.min(p1.y, p2.y) - 10;
        const w = Math.abs(p2.x - p1.x) + 20;
        const h = Math.abs(p2.y - p1.y) + 20;

        const sx = p1.x - minX;
        const sy = p1.y - minY;
        const ex = p2.x - minX;
        const ey = p2.y - minY;
        const c1x = sx + (ex - sx) * 0.6;
        const c2x = ex - (ex - sx) * 0.6;
        const isShown = revealedEdges.includes(idx);
        const pathLen = 1.5 * Math.hypot(ex - sx, ey - sy);

        return (
          <svg
            key={`${edge.from}-${edge.to}-${idx}`}
            className="absolute pointer-events-none"
            style={{
              left: `${minX}px`,
              top: `${minY}px`,
              width: `${w}px`,
              height: `${h}px`,
              zIndex: 100,
            }}
            viewBox={`0 0 ${w} ${h}`}
          >
            <defs>
              <path
                id={`leader-line-path-${idx}`}
                d={`M ${sx} ${sy} C ${c1x} ${sy} ${c2x} ${ey} ${ex} ${ey}`}
              />
              <linearGradient
                id={`shimmer-gradient-${idx}`}
                gradientUnits="userSpaceOnUse"
                x1={sx}
                y1={sy}
                x2={ex}
                y2={ey}
              >
                <stop offset="0%" stopColor="rgb(200, 200, 200)">
                  <animate
                    attributeName="stop-color"
                    values="rgb(200, 200, 200);rgb(255, 255, 255);rgb(200, 200, 200)"
                    dur="2s"
                    repeatCount="indefinite"
                    begin={`${idx * 0.2}s`}
                  />
                </stop>
                <stop offset="40%" stopColor="rgb(255, 255, 255)">
                  <animate
                    attributeName="stop-color"
                    values="rgb(255, 255, 255);rgb(200, 200, 200);rgb(255, 255, 255)"
                    dur="2s"
                    repeatCount="indefinite"
                    begin={`${idx * 0.2}s`}
                  />
                </stop>
                <stop offset="100%" stopColor="rgb(220, 220, 220)">
                  <animate
                    attributeName="stop-color"
                    values="rgb(220, 220, 220);rgb(200, 200, 200);rgb(255, 255, 255);rgb(220, 220, 220)"
                    dur="2s"
                    repeatCount="indefinite"
                    begin={`${idx * 0.2}s`}
                  />
                </stop>
              </linearGradient>

              <marker
                id={`leader-line-plug-start-${idx}`}
                orient="0"
                markerWidth="8.75"
                markerHeight="8.75"
                markerUnits="strokeWidth"
                viewBox="-5 -5 10 10"
              >
                <circle
                  cx="0"
                  cy="0"
                  r="4"
                  fill="rgb(222, 222, 222)"
                  stroke="rgb(255, 255, 255)"
                  strokeWidth="1"
                  style={{ opacity: isShown ? 1 : 0, transition: 'opacity 0.2s ease-in-out' }}
                />
              </marker>
              <marker
                id={`leader-line-plug-end-${idx}`}
                orient="0"
                markerWidth="8.75"
                markerHeight="8.75"
                markerUnits="strokeWidth"
                viewBox="-5 -5 10 10"
              >
                <circle
                  cx="0"
                  cy="0"
                  r="4"
                  fill="rgb(222, 222, 222)"
                  stroke="rgb(255, 255, 255)"
                  strokeWidth="1"
                  style={{ opacity: isShown ? 1 : 0, transition: 'opacity 0.2s ease-in-out' }}
                />
              </marker>
            </defs>

            <use
              href={`#leader-line-path-${idx}`}
              fill="none"
              stroke={`url(#shimmer-gradient-${idx})`}
              strokeWidth="1.5"
              markerStart={`url(#leader-line-plug-start-${idx})`}
              markerEnd={`url(#leader-line-plug-end-${idx})`}
              strokeDasharray={pathLen}
              strokeDashoffset={isShown ? 0 : pathLen}
              style={{ transition: 'stroke-dashoffset 0.4s ease-in-out' }}
            />
          </svg>
        );
      })}

      {/* Node Cards */}
      {isCompact ? (
        <div
          className="w-full h-full flex flex-col items-center justify-center relative px-4"
          style={{ gap: rowGap, zIndex: 50 }}
        >
          <div className="flex justify-center">{renderCard(PROCESS_NODES[0])}</div>
          <div className="flex justify-center" style={{ gap: colGap }}>
            {renderCard(PROCESS_NODES[1])}
            {renderCard(PROCESS_NODES[3])}
          </div>
          <div className="flex justify-center">{renderCard(PROCESS_NODES[2])}</div>
          <div className="flex justify-center">{renderCard(PROCESS_NODES[4])}</div>
          <div className="flex justify-center">{renderCard(PROCESS_NODES[5])}</div>
        </div>
      ) : (
        <div
          className="w-full h-full grid relative"
          style={{
            gridTemplateColumns: 'repeat(4, auto)',
            gridTemplateRows: 'repeat(3, auto)',
            gridTemplateAreas: `
              ". card2 . ."
              "card1 card3 card5 card6"
              ". card4 . ."
            `,
            gap: rowGap,
            columnGap: colGap,
            justifyContent: 'center',
            alignContent: 'center',
            zIndex: 50,
          }}
        >
          {PROCESS_NODES.map((node) => renderCard(node, node.gridArea))}
        </div>
      )}

      {/* Re-arrange Button */}
      <div
        className="absolute z-[70]"
        style={{
          bottom: isCompact ? 'clamp(16px, 4vh, 32px)' : '10%',
          left: isCompact ? '50%' : '83%',
          transform: isCompact ? 'translateX(-50%)' : 'translateX(0)',
        }}
      >
        <ParticleButton className="bg-lime-400" onClick={handleRearrange}>
          Reset Layout
        </ParticleButton>
      </div>
    </section>
  );
}

export function ProcessSection() {
  return (
    <section className="w-full" id="process">
      <div className="h-[20vh] max-md:h-[5vh] w-full relative border-b border-zinc-500/30">
        <div className="visible max-md:hidden size-[20vw] absolute left-[3vw] bottom-[1vw]">
          <HexGridCanvas variant={4} />
        </div>
        <div className="h-full w-px absolute top-0 left-1/2 -translate-x-1/2 bg-zinc-500/30" />
      </div>

      <div className="w-full relative px-[3vw] max-md:px-[6vw] pt-[20vh]">
        <div className="visible max-md:hidden size-[20vw] absolute right-[3vw] top-[6vw]">
          <HexGridCanvas variant={8} />
        </div>
        <div className="visible max-md:hidden z-[999] size-[20vw] absolute left-[3vw] bottom-[-16vw] pointer-events-none">
          <HexGridCanvas variant={1} />
        </div>

        <FallText>
          <h2 className="text-[8vw] max-md:text-[16vw] leading-none font-semibold font-display text-black uppercase">
            HOW WE <span className="text-lime-400">SHIP</span>
            <br />
            WITHOUT BLOAT
          </h2>
        </FallText>

        <div className="w-full md:w-[36%] ml-auto mt-[5vh] md:mt-0">
          <RevealText>
            <p className="text-[4vw] md:text-[1.28vw] font-sans max-md:leading-tight text-black">
              Every project follows six verifiable checkpoints—audit, blueprint, prototype,
              engineer, ship, and optimize. Drag any stage below to explore how we move from first
              teardown to client-owned launch without agency middlemen.
            </p>
          </RevealText>
          <AppLink href="/contact">
            <ParticleButton className="mt-[3vh] bg-lime-400">Start a Fit Call</ParticleButton>
          </AppLink>
        </div>
      </div>

      <div className="py-[20vh] max-md:px-[3vw] max-md:py-0">
        <ProcessGraph />
      </div>

      <div className="h-[10vh] w-full" />
    </section>
  );
}
