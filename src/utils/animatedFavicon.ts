/**
 * Animates the browser tab favicon for labs.phatom.dev:
 * Chamfered obsidian dock badge (#0E100D) with a rotating lime hexagonal vernier ring
 * (#A6F016) framing the geometric P monogram (#BBFD6A).
 */
export function initAnimatedFavicon(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let link = document.querySelector<HTMLLinkElement>('link[data-animated-favicon="true"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    link.type = 'image/png';
    link.setAttribute('data-animated-favicon', 'true');
    document.head.appendChild(link);
  }

  let angle = 0;
  let timerId: number | null = null;

  const drawFrame = () => {
    ctx.clearRect(0, 0, 64, 64);

    // Chamfered obsidian badge (#0E100D) matching bottom vernier dock
    const c = 10;
    ctx.beginPath();
    ctx.moveTo(c, 2);
    ctx.lineTo(62 - c, 2);
    ctx.lineTo(62, c);
    ctx.lineTo(62, 62 - c);
    ctx.lineTo(62 - c, 62);
    ctx.lineTo(c, 62);
    ctx.lineTo(2, 62 - c);
    ctx.lineTo(2, c);
    ctx.closePath();
    ctx.fillStyle = '#0E100D';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(166, 240, 22, 0.55)';
    ctx.stroke();

    // Rotating lime hexagonal outer ring
    ctx.save();
    ctx.translate(32, 32);
    ctx.rotate(angle);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 6;
      const x = Math.cos(a) * 21.5;
      const y = Math.sin(a) * 21.5;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = '#A6F016';
    ctx.lineWidth = 4.2;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();

    // Crisp architectural "P" monogram (#BBFD6A)
    ctx.fillStyle = '#BBFD6A';
    ctx.beginPath();
    ctx.moveTo(24, 20);
    ctx.lineTo(37, 20);
    ctx.lineTo(41, 24);
    ctx.lineTo(41, 31);
    ctx.lineTo(37, 35);
    ctx.lineTo(29.5, 35);
    ctx.lineTo(29.5, 44);
    ctx.lineTo(24, 44);
    ctx.closePath();
    ctx.fill();

    // Inner counter cutout of the P bowl
    ctx.fillStyle = '#0E100D';
    ctx.fillRect(29.5, 25, 6, 5);

    link!.href = canvas.toDataURL('image/png');
    angle += 0.085;
  };

  const start = () => {
    if (timerId !== null) return;
    drawFrame();
    timerId = window.setInterval(() => {
      if (document.visibilityState === 'visible') drawFrame();
    }, 110);
  };

  const stop = () => {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
  };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') start();
    else stop();
  });

  start();
}
