import React, { useEffect, useRef } from 'react';

interface NodeNetworkBackdropProps {
  theme: 'dark' | 'light';
}

interface NetworkNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
  hue: 'green' | 'gold';
}

interface EdgePulse {
  from: number;
  to: number;
  t: number;
  speed: number;
  hue: 'green' | 'gold';
}

/**
 * Hiệu ứng mạng lưới chuyển động kiểu Node.js chạy mượt trực tiếp trên toàn bộ giao diện web.
 * Hiển thị rõ nét trên cả nền tối và nền sáng, có xung sáng chạy dọc liên kết và phản hồi theo chuột.
 */
export const NodeNetworkBackdrop: React.FC<NodeNetworkBackdropProps> = ({ theme }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const pointer = { x: -9999, y: -9999, active: false };

    const makeNodes = (): NetworkNode[] => {
      const area = width * height;
      const count = Math.max(30, Math.min(72, Math.round(area / 20000)));
      const nodes: NetworkNode[] = [];
      for (let i = 0; i < count; i += 1) {
        const speed = 0.22 + Math.random() * 0.36;
        const angle = Math.random() * Math.PI * 2;
        nodes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: 1.8 + Math.random() * 2.2,
          phase: Math.random() * Math.PI * 2,
          hue: i % 3 === 0 ? 'gold' : 'green',
        });
      }
      return nodes;
    };

    let nodes = makeNodes();
    let pulses: EdgePulse[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      nodes = makeNodes();
      pulses = [];
    };

    const handleMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };

    const handleLeave = () => {
      pointer.active = false;
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerleave', handleLeave);

    const maxDist = 165;
    const pointerDist = 200;

    const renderFrame = (timeMs: number) => {
      const isDark = theme === 'dark';
      ctx.clearRect(0, 0, width, height);

      if (!prefersReduced) {
        for (const node of nodes) {
          node.x += node.vx;
          node.y += node.vy;

          if (node.x < -16) node.x = width + 16;
          else if (node.x > width + 16) node.x = -16;
          if (node.y < -16) node.y = height + 16;
          else if (node.y > height + 16) node.y = -16;

          if (pointer.active) {
            const dx = pointer.x - node.x;
            const dy = pointer.y - node.y;
            const d = Math.hypot(dx, dy);
            if (d > 18 && d < pointerDist) {
              const pull = (1 - d / pointerDist) * 0.012;
              node.x += dx * pull;
              node.y += dy * pull;
            }
          }
        }
      }

      // Vẽ các đường nối mượt giữa những nút gần nhau + thỉnh thoảng sinh xung năng lượng
      const edgeCandidates: Array<[number, number]> = [];
      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < maxDist) {
            edgeCandidates.push([i, j]);
            const alpha = (1 - dist / maxDist) * (isDark ? 0.34 : 0.2);
            ctx.strokeStyle =
              a.hue === 'gold' && b.hue === 'gold'
                ? isDark
                  ? `rgba(240, 185, 73, ${alpha * 1.15})`
                  : `rgba(180, 105, 14, ${alpha})`
                : isDark
                  ? `rgba(16, 185, 129, ${alpha})`
                  : `rgba(5, 150, 105, ${alpha})`;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }

        if (pointer.active) {
          const pdx = pointer.x - a.x;
          const pdy = pointer.y - a.y;
          const pdist = Math.hypot(pdx, pdy);
          if (pdist < pointerDist) {
            const alpha = (1 - pdist / pointerDist) * (isDark ? 0.52 : 0.36);
            ctx.strokeStyle = isDark
              ? `rgba(240, 185, 73, ${alpha})`
              : `rgba(180, 105, 14, ${alpha})`;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }
      }

      // Xung ánh sáng di chuyển dọc theo các đường nối (chất Node.js hiện đại)
      if (!prefersReduced) {
        if (pulses.length < 10 && edgeCandidates.length > 0 && Math.random() < 0.08) {
          const [from, to] = edgeCandidates[Math.floor(Math.random() * edgeCandidates.length)];
          pulses.push({
            from,
            to,
            t: 0,
            speed: 0.014 + Math.random() * 0.014,
            hue: nodes[from].hue === 'gold' ? 'gold' : 'green',
          });
        }

        const nextPulses: EdgePulse[] = [];
        for (const p of pulses) {
          p.t += p.speed;
          if (p.t >= 1) continue;
          const a = nodes[p.from];
          const b = nodes[p.to];
          if (!a || !b || Math.hypot(a.x - b.x, a.y - b.y) > maxDist * 1.15) continue;

          const px = a.x + (b.x - a.x) * p.t;
          const py = a.y + (b.y - a.y) * p.t;
          const alpha = Math.sin(p.t * Math.PI) * (isDark ? 0.92 : 0.72);
          ctx.fillStyle =
            p.hue === 'gold'
              ? isDark
                ? `rgba(246, 200, 110, ${alpha})`
                : `rgba(180, 125, 20, ${alpha})`
              : isDark
                ? `rgba(110, 231, 155, ${alpha})`
                : `rgba(22, 163, 74, ${alpha})`;
          ctx.beginPath();
          ctx.arc(px, py, 2.5, 0, Math.PI * 2);
          ctx.fill();
          nextPulses.push(p);
        }
        pulses = nextPulses;
      }

      // Vẽ các nút phát sáng nhịp nhẹ
      const t = timeMs * 0.0022;
      for (const node of nodes) {
        const pulse = prefersReduced ? 1 : 0.78 + 0.22 * Math.sin(t + node.phase);
        const radius = node.r * pulse;
        const fillAlpha = (isDark ? 0.68 : 0.56) * pulse;
        const glowAlpha = (isDark ? 0.22 : 0.14) * pulse;

        ctx.fillStyle =
          node.hue === 'gold'
            ? isDark
              ? `rgba(217, 179, 108, ${glowAlpha})`
              : `rgba(180, 128, 32, ${glowAlpha})`
            : isDark
              ? `rgba(104, 211, 145, ${glowAlpha})`
              : `rgba(34, 155, 86, ${glowAlpha})`;
        ctx.beginPath();
        ctx.arc(node.x, node.y, radius * 3.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle =
          node.hue === 'gold'
            ? isDark
              ? `rgba(242, 207, 132, ${fillAlpha})`
              : `rgba(166, 116, 20, ${fillAlpha})`
            : isDark
              ? `rgba(110, 231, 155, ${fillAlpha})`
              : `rgba(22, 142, 72, ${fillAlpha})`;
        ctx.beginPath();
        ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerleave', handleLeave);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 z-0"
    />
  );
};
