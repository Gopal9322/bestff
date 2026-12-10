import React, { useEffect, useRef } from 'react';

interface ConfettiBurstProps {
  active: boolean;
  continuous?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  alpha: number;
}

const COLORS = ['#A855F7', '#EC4899', '#38BDF8', '#FACC15', '#F472B6', '#F59E0B'];

export const ConfettiBurst: React.FC<ConfettiBurstProps> = ({ active, continuous = false }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const particles: Particle[] = [];

    const spawnBatch = (count: number, fromTop = false) => {
      for (let i = 0; i < count; i++) {
        particles.push({
          x: fromTop ? Math.random() * canvas.width : canvas.width * (0.2 + Math.random() * 0.6),
          y: fromTop ? -12 - Math.random() * 60 : canvas.height * 0.45,
          vx: (Math.random() - 0.5) * (fromTop ? 3 : 10),
          vy: fromTop ? 2 + Math.random() * 4 : -4 - Math.random() * 9,
          size: 6 + Math.random() * 7,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.2,
          alpha: 1,
        });
      }
    };

    spawnBatch(continuous ? 48 : 80, continuous);

    let raf = 0;
    let tick = 0;

    const loop = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      tick++;

      if (continuous && tick % 18 === 0 && particles.length < 130) {
        spawnBatch(8, true);
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += continuous ? 0.08 : 0.22;
        p.rotation += p.vRot;
        if (!continuous && p.y > canvas.height * 0.85) {
          p.alpha -= 0.03;
        }

        if (p.alpha <= 0 || p.y > canvas.height + 40) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size * 0.32, p.size, p.size * 0.64);
        ctx.restore();
      }

      if (particles.length > 0 || continuous) {
        raf = requestAnimationFrame(loop);
      }
    };

    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [active, continuous]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-50"
      aria-hidden="true"
    />
  );
};
