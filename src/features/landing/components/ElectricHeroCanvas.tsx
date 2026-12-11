import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  hue: 'cyan' | 'volt' | 'silver';
}

interface BoltSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
}

interface LightningBolt {
  segments: BoltSegment[];
  life: number;
  maxLife: number;
}

function createBranchingBolt(startX: number, startY: number, endX: number, endY: number, width: number, depth: number, compact = false): BoltSegment[] {
  const segments: BoltSegment[] = [];
  const steps = depth === 0 ? (compact ? 9 : 11) : 5;
  let prevX = startX;
  let prevY = startY;

  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const baseJitter = depth === 0 ? (compact ? 24 : 36) : compact ? 12 : 18;
    const jitter = baseJitter * Math.sin(t * Math.PI);
    const nx = startX + (endX - startX) * t + (Math.random() - 0.5) * jitter;
    const ny = startY + (endY - startY) * t + (Math.random() - 0.5) * jitter;
    segments.push({ x1: prevX, y1: prevY, x2: nx, y2: ny, width });

    if (depth === 0 && i > 2 && i < steps - 1 && Math.random() < 0.34) {
      const branchAngle = (Math.random() - 0.5) * 1.1;
      const branchLen = (compact ? 26 : 45) + Math.random() * (compact ? 42 : 75);
      const bx = nx + Math.cos(branchAngle) * branchLen * (Math.random() > 0.5 ? 1 : -1);
      const by = ny + Math.abs(Math.sin(branchAngle)) * branchLen + (compact ? 16 : 25);
      segments.push(...createBranchingBolt(nx, ny, bx, by, width * 0.55, 1, compact));
    }
    prevX = nx;
    prevY = ny;
  }

  return segments;
}

const ElectricHeroCanvas = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let isVisible = true;
    let mouseX = 0.72;
    let mouseY = 0.48;

    const particles: Particle[] = [];
    const bolts: LightningBolt[] = [];
    let nextBoltAt = performance.now() + 450;

    const seedParticles = () => {
      particles.length = 0;
      const count = width < 768 ? 28 : 56;
      for (let i = 0; i < count; i++) {
        const roll = Math.random();
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: -(0.35 + Math.random() * 1.1),
          vy: (Math.random() - 0.5) * 0.25,
          size: 1 + Math.random() * 1.9,
          alpha: 0.22 + Math.random() * 0.55,
          hue: roll < 0.45 ? 'cyan' : roll < 0.85 ? 'volt' : 'silver',
        });
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedParticles();
    };

    const spawnBolt = () => {
      if (width < 200 || height < 200) return;
      const isMobile = width < 768;
      const startX = isMobile ? width * (0.14 + Math.random() * 0.72) : width * (0.48 + Math.random() * 0.42);
      const startY = isMobile ? height * (0.02 + Math.random() * 0.06) : height * (0.04 + Math.random() * 0.16);
      const endX = startX + (Math.random() - 0.5) * (width * (isMobile ? 0.3 : 0.18));
      const endY = isMobile ? height * (0.38 + Math.random() * 0.2) : height * (0.42 + Math.random() * 0.28);
      bolts.push({
        segments: createBranchingBolt(startX, startY, endX, endY, isMobile ? 1.55 : 1.9, 0, isMobile),
        life: 0,
        maxLife: 24 + Math.random() * 14,
      });
    };

    const drawStatic = () => {
      ctx.clearRect(0, 0, width, height);
      const isMobile = width < 768;
      const cx = isMobile ? width * 0.5 : width * 0.72;
      const cy = isMobile ? height * 0.55 : height * 0.45;
      const glow = ctx.createRadialGradient(cx, cy, 20, cx, cy, Math.max(width * (isMobile ? 0.65 : 0.42), 260));
      glow.addColorStop(0, 'rgba(0, 212, 255, 0.16)');
      glow.addColorStop(0.5, 'rgba(35, 137, 255, 0.09)');
      glow.addColorStop(1, 'rgba(4, 8, 18, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);
    };

    const render = (now: number) => {
      if (!isVisible) {
        rafId = 0;
        return;
      }

      ctx.clearRect(0, 0, width, height);

      // Interactive ambient electric field glow
      const isMobile = width < 768;
      const gx = isMobile ? width * 0.5 : width * (0.62 + (mouseX - 0.5) * 0.14);
      const gy = isMobile ? height * 0.56 : height * (0.46 + (mouseY - 0.5) * 0.12);
      const field = ctx.createRadialGradient(gx, gy, 10, gx, gy, Math.max(width * (isMobile ? 0.65 : 0.42), 280));
      field.addColorStop(0, 'rgba(0, 212, 255, 0.16)');
      field.addColorStop(0.42, 'rgba(35, 137, 255, 0.09)');
      field.addColorStop(1, 'rgba(4, 8, 18, 0)');
      ctx.fillStyle = field;
      ctx.fillRect(0, 0, width, height);

      // Subtle electric horizon speed streams
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < -30) {
          p.x = width + 20;
          p.y = Math.random() * height;
        }
        if (p.y < -10) p.y = height + 10;
        if (p.y > height + 10) p.y = -10;

        // Concentrate brilliance on the car/right side on desktop, evenly across mobile electric field
        const spatialBias = isMobile ? 0.72 : Math.min(1, Math.max(0.22, (p.x / Math.max(width, 1)) * 1.15));
        const finalAlpha = p.alpha * spatialBias;

        const color =
          p.hue === 'cyan'
            ? `rgba(0, 212, 255, ${finalAlpha})`
            : p.hue === 'volt'
              ? `rgba(56, 189, 248, ${finalAlpha})`
              : `rgba(226, 238, 255, ${finalAlpha * 0.85})`;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();

        // Trailing kinetic current tail on larger cyan sparks
        if (p.size > 1.8) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + 18 + p.size * 6, p.y);
          ctx.strokeStyle = `rgba(56, 189, 248, ${finalAlpha * 0.35})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      // Periodic high-voltage lightning arcs behind the car silhouette
      if (now >= nextBoltAt) {
        spawnBolt();
        nextBoltAt = now + 2100 + Math.random() * 2200;
      }

      for (let i = bolts.length - 1; i >= 0; i--) {
        const bolt = bolts[i];
        bolt.life += 1;
        if (bolt.life >= bolt.maxLife) {
          bolts.splice(i, 1);
          continue;
        }

        const progress = bolt.life / bolt.maxLife;
        // Brief double-flicker feel like real electric discharge
        const flicker = progress < 0.22 ? 1 : progress < 0.35 ? 0.35 : (1 - progress) * 0.9;

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Outer electric blue glow
        ctx.shadowColor = 'rgba(0, 212, 255, 0.9)';
        ctx.shadowBlur = 16;
        ctx.strokeStyle = `rgba(35, 137, 255, ${0.58 * flicker})`;
        for (const seg of bolt.segments) {
          ctx.beginPath();
          ctx.moveTo(seg.x1, seg.y1);
          ctx.lineTo(seg.x2, seg.y2);
          ctx.lineWidth = seg.width * 2.4;
          ctx.stroke();
        }

        // Crisp white-cyan core
        ctx.shadowBlur = 6;
        ctx.strokeStyle = `rgba(224, 247, 255, ${0.85 * flicker})`;
        for (const seg of bolt.segments) {
          ctx.beginPath();
          ctx.moveTo(seg.x1, seg.y1);
          ctx.lineTo(seg.x2, seg.y2);
          ctx.lineWidth = seg.width * 0.75;
          ctx.stroke();
        }
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(render);
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (width <= 0 || height <= 0) return;
      mouseX = e.clientX / width;
      mouseY = e.clientY / height;
    };

    resize();
    if (prefersReduced) {
      drawStatic();
      window.addEventListener('resize', () => {
        resize();
        drawStatic();
      });
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (isVisible && !rafId) {
          rafId = window.requestAnimationFrame(render);
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(canvas);

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    rafId = window.requestAnimationFrame(render);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="rv-electric-canvas"
    />
  );
};

export default ElectricHeroCanvas;
