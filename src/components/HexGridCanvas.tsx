import { useCallback, useEffect, useMemo, useRef } from 'react';

const HEX_CLUSTER_VARIANTS: [number, number][][] = [
  [[3,3],[2,3],[3,2],[3,4],[4,3],[1,3],[2,2],[2,4],[3,1],[3,5],[4,2],[4,4],[5,3],[0,3],[1,2],[1,4],[5,2],[5,4],[6,3]],
  [[2,2],[2,3],[2,4],[3,1],[3,2],[3,3],[3,4],[3,5],[4,2],[4,3],[4,4],[5,2],[5,3],[1,3],[1,4]],
  [[1,2],[1,3],[2,2],[2,3],[2,4],[3,2],[3,3],[3,4],[3,5],[4,2],[4,3],[5,2],[5,3],[5,4],[6,3],[6,4]],
  [[1,4],[1,5],[2,3],[2,4],[2,5],[3,2],[3,3],[3,4],[4,1],[4,2],[4,3],[4,4],[5,2],[5,3],[6,2]],
  [[3,1],[3,2],[3,3],[3,4],[3,5],[2,3],[2,4],[4,3],[4,4],[1,4],[1,5],[5,4],[5,5],[0,5],[6,5]],
  [[1,2],[1,3],[1,4],[2,1],[2,5],[3,1],[3,5],[4,1],[4,5],[5,2],[5,3],[5,4]],
  [[0,3],[1,3],[2,3],[3,3],[4,3],[5,3],[6,3],[3,0],[3,1],[3,2],[3,4],[3,5],[3,6]],
  [[0,1],[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[2,2],[2,3],[2,4],[3,3],[3,4],[4,3]],
  [[1,1],[1,2],[2,2],[2,3],[3,3],[3,4],[4,4],[4,5],[5,3],[5,4],[6,2],[6,3]],
  [[1,2],[1,4],[2,1],[2,2],[2,3],[2,4],[2,5],[3,1],[3,2],[3,3],[3,4],[3,5],[4,2],[4,3],[4,4],[5,3]],
  [[0,0],[0,1],[1,1],[1,2],[2,2],[2,3],[3,3],[3,4],[4,4],[4,5],[5,5],[5,6]],
  [[2,2],[2,3],[2,4],[3,2],[3,3],[3,4],[4,2],[4,3],[4,4]],
];

interface HexCell {
  key: string;
  x: number;
  y: number;
  vertices: { x: number; y: number }[];
  distance: number;
}

interface HexAnimState {
  fill: number;
  targetFill: number;
  border: number;
  targetBorder: number;
  glow: number;
}

export function HexGridCanvas({ variant = 3 }: { variant?: number }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);
  const wavePosRef = useRef(-3);
  const hoveredKeyRef = useRef<string | null>(null);
  const cellStatesRef = useRef<Map<string, HexAnimState>>(new Map());
  const visibleRef = useRef(false);

  const hexRadius = 20;
  const hexWidth = hexRadius * Math.sqrt(3);

  const chosenIndex =
    variant >= 0 && variant < HEX_CLUSTER_VARIANTS.length ? variant : 3;

  const { cells, maxDist, width, height } = useMemo(() => {
    const activeSet = new Set<string>();
    const distMap = new Map<string, number>();

    for (const [r, c] of HEX_CLUSTER_VARIANTS[chosenIndex]) {
      if (r >= 0 && r < 7 && c >= 0 && c < 7) {
        activeSet.add(`${r}-${c}`);
      }
    }

    for (const key of activeSet) {
      const [r, c] = key.split('-').map(Number);
      distMap.set(key, Math.abs(r - 3) + Math.abs(c - 3));
    }

    const built: HexCell[] = [];
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const key = `${r}-${c}`;
        if (!activeSet.has(key)) continue;
        const rowShift = r % 2 === 1 ? hexWidth / 2 : 0;
        const cx = c * hexWidth + rowShift + hexWidth / 2 + 5;
        const cy = r * (hexRadius * 1.5) + hexRadius + 5;
        const vertices = Array.from({ length: 6 }, (_, k) => {
          const angle = (Math.PI / 3) * k - Math.PI / 2;
          return {
            x: cx + hexRadius * Math.cos(angle),
            y: cy + hexRadius * Math.sin(angle),
          };
        });
        built.push({ key, x: cx, y: cy, vertices, distance: distMap.get(key) ?? 0 });
      }
    }

    const mDist = Math.max(...Array.from(distMap.values()), 1);
    return {
      cells: built,
      maxDist: mDist,
      width: Math.round(7 * hexWidth + hexWidth / 2 + 10),
      height: 240,
    };
  }, [chosenIndex, hexWidth]);

  const hitTestHex = useCallback((px: number, py: number, cell: HexCell) => {
    const dx = Math.abs(px - cell.x);
    const dy = Math.abs(py - cell.y);
    return dx <= hexRadius && dy <= hexRadius && dx + 0.5 * dy < hexRadius;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const states = cellStatesRef.current;
    states.clear();
    for (const cell of cells) {
      states.set(cell.key, { fill: 0, targetFill: 0, border: 0, targetBorder: 0, glow: 0 });
    }

    let lastTime = performance.now();

    const drawCell = (cell: HexCell, st: HexAnimState, isHovered: boolean, tSec: number) => {
      ctx.save();
      const { fill, border, glow } = st;

      if (glow > 0.01 || isHovered) {
        const gStrength = isHovered ? 0.8 : glow;
        const rg = ctx.createRadialGradient(cell.x, cell.y, 0, cell.x, cell.y, 36);
        rg.addColorStop(0, `rgba(163, 230, 53, ${0.5 * gStrength})`);
        rg.addColorStop(0.4, `rgba(163, 230, 53, ${0.2 * gStrength})`);
        rg.addColorStop(1, 'rgba(163, 230, 53, 0)');
        ctx.beginPath();
        ctx.arc(cell.x, cell.y, 36, 0, Math.PI * 2);
        ctx.fillStyle = rg;
        ctx.fill();
      }

      ctx.beginPath();
      ctx.moveTo(cell.vertices[0].x, cell.vertices[0].y);
      for (let i = 1; i < 6; i++) ctx.lineTo(cell.vertices[i].x, cell.vertices[i].y);
      ctx.closePath();
      ctx.strokeStyle = 'rgba(163, 230, 53, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      if (fill > 0.01 || isHovered) {
        const fStrength = isHovered ? Math.max(fill, 0.7) : fill;
        const lg = ctx.createLinearGradient(
          cell.x - hexRadius,
          cell.y - hexRadius,
          cell.x + hexRadius,
          cell.y + hexRadius
        );
        lg.addColorStop(0, `rgba(163, 230, 53, ${0.9 * fStrength})`);
        lg.addColorStop(0.5, `rgba(190, 242, 100, ${fStrength})`);
        lg.addColorStop(1, `rgba(163, 230, 53, ${0.7 * fStrength})`);
        ctx.fillStyle = lg;
        ctx.fill();
      }

      if (border > 0.01) {
        ctx.beginPath();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        let remaining = border * 6;
        let moved = false;
        for (let i = 0; i < 6 && remaining > 0; i++) {
          const p0 = cell.vertices[i];
          const p1 = cell.vertices[(i + 1) % 6];
          if (!moved) {
            ctx.moveTo(p0.x, p0.y);
            moved = true;
          }
          if (remaining >= 1) {
            ctx.lineTo(p1.x, p1.y);
            remaining -= 1;
          } else {
            ctx.lineTo(p0.x + (p1.x - p0.x) * remaining, p0.y + (p1.y - p0.y) * remaining);
            remaining = 0;
          }
        }
        const sg = ctx.createLinearGradient(cell.x - hexRadius, cell.y, cell.x + hexRadius, cell.y);
        const pulse = 0.7 + 0.3 * Math.sin(tSec * 5 + cell.distance);
        sg.addColorStop(0, `rgba(163, 230, 53, ${border * pulse})`);
        sg.addColorStop(0.5, `rgba(220, 252, 150, ${border})`);
        sg.addColorStop(1, `rgba(163, 230, 53, ${border * pulse})`);
        ctx.strokeStyle = sg;
        ctx.lineWidth = isHovered ? 3.5 : 3;
        ctx.stroke();
      }

      if (fill > 0.5) {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const ix = cell.x + (cell.vertices[i].x - cell.x) * 0.65;
          const iy = cell.y + (cell.vertices[i].y - cell.y) * 0.65;
          if (i === 0) ctx.moveTo(ix, iy);
          else ctx.lineTo(ix, iy);
        }
        ctx.closePath();
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.25 * fill})`;
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }
      ctx.restore();
    };

    const render = (now: number) => {
      if (!visibleRef.current) {
        rafRef.current = null;
        return;
      }
      rafRef.current = requestAnimationFrame(render);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const tSec = now / 1000;
      const dampFill = 1 - Math.exp(-7.5 * dt);
      const dampBorder = 1 - Math.exp(-9.5 * dt);
      const dampGlow = 1 - Math.exp(-6.2 * dt);

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      wavePosRef.current += dt * 4.8;
      if (wavePosRef.current > maxDist + 5.5) {
        wavePosRef.current = -3.5;
      }

      for (const cell of cells) {
        const st = states.get(cell.key);
        if (!st) continue;
        const delta = cell.distance - wavePosRef.current;

        if (delta > -2.5 && delta < 1.25) {
          const norm = 1 - Math.abs(delta + 0.6) / 1.9;
          st.targetFill = Math.max(0, Math.min(1, norm));
          st.targetBorder = Math.max(0, Math.min(1, norm * 1.2));
        } else {
          st.targetFill = 0;
          st.targetBorder = 0;
        }

        st.fill += (st.targetFill - st.fill) * dampFill;
        st.border += (st.targetBorder - st.border) * dampBorder;
        st.glow += (st.fill * 0.85 - st.glow) * dampGlow;

        drawCell(cell, st, hoveredKeyRef.current === cell.key, tSec);
      }
    };

    const startLoop = () => {
      if (rafRef.current === null) {
        lastTime = performance.now();
        rafRef.current = requestAnimationFrame(render);
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        const isVis = entries[0]?.isIntersecting ?? false;
        visibleRef.current = isVis;
        if (isVis) {
          startLoop();
        } else if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      },
      { rootMargin: '150px 0px' }
    );
    io.observe(wrap);

    const onMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const sx = ((e.clientX - rect.left) / rect.width) * canvas.width;
      const sy = ((e.clientY - rect.top) / rect.height) * canvas.height;
      let hit: string | null = null;
      for (const cell of cells) {
        if (hitTestHex(sx, sy, cell)) {
          hit = cell.key;
          break;
        }
      }
      hoveredKeyRef.current = hit;
    };

    const onMouseLeave = () => {
      hoveredKeyRef.current = null;
    };

    canvas.addEventListener('mousemove', onMouseMove, { passive: true });
    canvas.addEventListener('mouseleave', onMouseLeave);

    return () => {
      io.disconnect();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mouseleave', onMouseLeave);
    };
  }, [cells, maxDist, hitTestHex]);

  return (
    <div ref={wrapRef} className="w-full h-full flex items-center justify-center overflow-hidden">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="w-full h-full"
        style={{ objectFit: 'contain' }}
      />
    </div>
  );
}
