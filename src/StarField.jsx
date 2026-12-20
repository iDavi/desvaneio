import { useLayoutEffect, useRef } from 'react';
import { projectSky } from './sky';

const red = '#ff8181';
const bright = '#ffaaaa';

// Alternate tips and inner corners, with one tip pointing straight up.
const outline = Array.from({ length: 10 }, (_, i) => {
  const angle = i * Math.PI / 5 - Math.PI / 2;
  const r = i % 2 ? .42 : 1;
  return [r * Math.cos(angle), r * Math.sin(angle)];
});

function star(ctx, x, y, radius) {
  if (radius <= 2) {
    ctx.fillRect(x, y, radius, radius);
    return;
  }
  ctx.beginPath();
  for (const [dx, dy] of outline) ctx.lineTo(x + dx * radius, y + dy * radius);
  ctx.closePath();
  ctx.fill();
}

// The background has no playback clock. Redraw only when the stage resizes.
export default function StarField() {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const canvas = ref.current;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const ratio = Math.min(window.devicePixelRatio, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const size = Math.min(1.2, Math.max(.75, width / 1000));
      ctx.fillStyle = red;
      ctx.globalAlpha = .32;
      const total = Math.min(150, width * height / 8500);
      for (let i = 1; i < total; i++) {
        star(ctx, width * ((i * .754877666) % 1), height * ((i * .569840296) % 1), i % 2 + 1);
      }
      ctx.strokeStyle = red;
      for (const [j, { points, lines }] of projectSky(width, height).entries()) {
        ctx.globalAlpha = j ? .21 : .33;
        for (const line of lines) {
          ctx.beginPath();
          for (const i of line) ctx.lineTo(...points[i]);
          ctx.stroke();
        }
        points.forEach(([x, y], i) => {
          const main = j === 0 && i === 0;
          ctx.globalAlpha = main ? .8 : .55;
          ctx.fillStyle = main ? bright : red;
          star(ctx, x, y, size * (main ? 12 : i % 3 === 0 ? 6 : 4));
        });
      }
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);
  return <canvas ref={ref} className="song-stars" />;
}
