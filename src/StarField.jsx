import { useLayoutEffect, useRef, useState } from 'react';

// Each row follows the same path as its leader, a fraction of a beat behind.
const routes = {
  csirac: { period: 240 / 145, slope: -.18, bend: 0, count: 11 },
  'when-you-sleep': { period: 4.8, slope: -.12, bend: .16, count: 6 },
  infohazard: { period: 240 / 148, slope: .34, bend: -.08, count: 9 },
  'somebody-pay-nina': { period: 240 / 135, slope: -.26, bend: .07, count: 8 },
};

function fraction(n) {
  return n - Math.floor(n);
}

function star(ctx, x, y, radius) {
  const px = Math.round(x);
  const py = Math.round(y);
  if (radius <= 2) {
    ctx.fillRect(px, py, radius, radius);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(px, py - radius);
  for (let i = 0; i < 4; i++) {
    const dx = [1, 0, -1, 0][i];
    const dy = [0, 1, 0, -1][i];
    ctx.quadraticCurveTo(px + (dx + dy) * radius * .14, py + (dy - dx) * radius * .14,
      px + dx * radius, py + dy * radius);
  }
  ctx.fill();
}

function draw(ctx, width, height, song, time, cue) {
  const { name, age, progress } = cue ?? {};
  const { period, slope, bend, count } = routes[song];
  const size = Math.min(1.35, Math.max(.75, width / 1000));
  const cycle = time / period;
  ctx.clearRect(0, 0, width, height);
  if (name === 'silence') return;
  if (name === 'candle') {
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffde95';
    star(ctx, width * .5, height * .18, size * (12 + 1.4 * Math.sin(age * 23)));
    return;
  }
  const spread = name === 'gather' ? 1 - .94 * progress :
    name === 'scatter' ? Math.min(1, age * 1.6) : 1;
  const dim = name === 'sleep' ? 1 - .94 * progress : name === 'away' ? 1 - progress : 1;
  // A few bright points drift faster than the distant stars.
  const total = Math.min(270, Math.ceil(width * height / 5500));
  for (let i = 1; i <= total; i++) {
    const near = i % 11 === 0;
    let x = fraction(i * .754877666 + cycle * (near ? .018 : .003));
    let y = fraction(i * .569840296);
    if (name === 'storm') {
      x = fraction(x - age * (near ? 2 : 1.2));
      y = fraction(y + age * .85);
    }
    if (name === 'down') y += .75 * progress ** 2;
    if (name === 'away') x += .65 * progress ** 2;
    ctx.fillStyle = near ? '#f1e6e2' : '#abbaff';
    ctx.globalAlpha = dim * (.42 + .28 * Math.sin(i * 7 + cycle * 2));
    if (name === 'storm') {
      ctx.strokeStyle = ctx.fillStyle;
      ctx.beginPath();
      ctx.moveTo(width * x, height * y);
      ctx.lineTo(width * (x + (near ? .065 : .025)), height * (y - (near ? .028 : .018)));
      ctx.stroke();
    }
    star(ctx, width * (.5 + (x - .5) * spread), height * (.5 + (y - .5) * spread),
      near ? 4 * size : 1 + i % 2);
  }

  if (['storm', 'gather', 'scatter', 'sleep', 'down', 'away'].includes(name)) return;

  // The same procession traces a soft ellipse in the dream and a hard rectangle on screen.
  if (name === 'orbit' || name === 'screen') {
    for (let i = 0; i < 24; i++) {
      const t = fraction(age * .45 - i / 24);
      const a = t * Math.PI * 2;
      const x = name === 'orbit' ? .5 + .39 * Math.cos(a) : .1 + .8 * Math.max(0, Math.min(1, 4 * t, 3 - 4 * t));
      const y = name === 'orbit' ? .5 + .34 * Math.sin(a) : .15 + .7 * Math.max(0, Math.min(1, 4 * t - 1, 4 - 4 * t));
      ctx.globalAlpha = 1 - i / 31;
      ctx.fillStyle = '#fff4dc';
      star(ctx, width * x, height * y, size * (i === 0 ? 12 : 6));
    }
    return;
  }

  const pass = Math.floor(cycle);
  const lane = [.25, .78, .41, .65, .15, .84][pass % 6];
  const reverse = song === 'infohazard' ? pass % 2 === 1 : song === 'somebody-pay-nina';
  let lead = fraction(cycle) * 1.85 - .04;
  if (name === 'stutter') lead = .36 + .45 * fraction(progress * cue.repeats);
  if (name === 'rush') lead = age * 2.7;
  if (name === 'headless') lead = .2 + .9 * progress;
  for (let i = 0; i < count; i++) {
    if (name === 'headless' && i === 0) continue;
    const u = lead - i * .052;
    if (u < -.03 || u > 1.03) continue;
    const x = reverse ? 1 - u : u;
    const y = lane + slope * (u - .5) + bend * Math.sin(Math.PI * u);
    ctx.fillStyle = i < 3 ? '#fff4dc' : '#aabaff';
    ctx.globalAlpha = 1 - i / count * .7;
    star(ctx, width * x, height * y, size * (i === 0 ? 13 : 8 - i * .48));
  }
}

export default function StarField({ song, time, cue }) {
  const ref = useRef(null);
  const [bounds, setBounds] = useState(null);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => setBounds(entry.contentRect));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    if (!bounds) return;
    const { width, height } = bounds;
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const ratio = Math.min(window.devicePixelRatio, 2);
    const w = Math.round(width * ratio);
    const h = Math.round(height * ratio);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw(ctx, width, height, song, time, cue);
  }, [bounds, song, time, cue]);
  return <canvas ref={ref} className="song-stars" />;
}
