import { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { flightAt, flightTimes, projectSky } from './sky';

const red = '#ff8181';
const bright = '#ffaaaa';

// Each row follows the same path as its leader, a fraction of a beat behind.
const routes = {
  csirac: { period: 240 / 145, bend: -.11, count: 11 },
  'when-you-sleep': { period: 4.8, bend: .16, count: 6 },
  infohazard: { period: 240 / 148, bend: -.08, count: 9 },
  'somebody-pay-nina': { period: 240 / 135, bend: .07, count: 8 },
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

function constellations(ctx, sky, size, light, pulse, solitary) {
  ctx.strokeStyle = red;
  ctx.lineWidth = 1;
  for (const [j, { points, lines }] of sky.entries()) {
    if (!solitary) {
      ctx.globalAlpha = light * (j ? .32 : .58);
      for (const line of lines) {
        ctx.beginPath();
        for (const i of line) ctx.lineTo(...points[i]);
        ctx.stroke();
      }
    }
    points.forEach(([x, y], i) => {
      const fomalhaut = j === 0 && i === 0;
      if (solitary && !fomalhaut) return;
      ctx.globalAlpha = light * (fomalhaut ? 1 : .83);
      ctx.fillStyle = fomalhaut ? bright : red;
      star(ctx, x, y, size * (fomalhaut ? 14 + 5 * pulse : i % 3 === 0 ? 6 : 4));
      if (fomalhaut) {
        ctx.font = `italic ${Math.max(12, size * 14)}px Ubuntu, sans-serif`;
        ctx.textAlign = 'right';
        ctx.fillText('Fomalhaut', x - 19 * size, y + 4);
      }
    });
  }
}

function draw(ctx, width, height, song, time, cue, sky, times) {
  const { name, age, progress } = cue ?? {};
  const { period, bend, count } = routes[song];
  const size = Math.min(1.35, Math.max(.75, width / 1000));
  const cycle = time / period;
  ctx.clearRect(0, 0, width, height);
  if (name === 'silence') return;
  const { index, progress: phase } = flightAt(times, time);
  if (name === 'candle') {
    constellations(ctx, sky, size, 1, .5 + .35 * Math.sin(age * 23), true);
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
    ctx.fillStyle = red;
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

  const pulse = index % 2 === 0 ? (1 - phase) ** 6 : phase ** 6;
  const light = name === 'storm' ? .24 : name === 'down' ? 1 - progress : dim * spread;
  constellations(ctx, sky, size, light, pulse, false);
  if (['storm', 'gather', 'scatter', 'sleep', 'down', 'away'].includes(name)) return;

  // The same procession traces a soft ellipse in the dream and a hard rectangle on screen.
  if (name === 'orbit' || name === 'screen') {
    for (let i = 0; i < 24; i++) {
      const t = fraction(age * .45 - i / 24);
      const a = t * Math.PI * 2;
      const x = name === 'orbit' ? .5 + .39 * Math.cos(a) : .1 + .8 * Math.max(0, Math.min(1, 4 * t, 3 - 4 * t));
      const y = name === 'orbit' ? .5 + .34 * Math.sin(a) : .15 + .7 * Math.max(0, Math.min(1, 4 * t - 1, 4 - 4 * t));
      ctx.globalAlpha = 1 - i / 31;
      ctx.fillStyle = red;
      star(ctx, width * x, height * y, size * (i === 0 ? 12 : 6));
    }
    return;
  }

  const fomalhaut = sky[0].points[0];
  const stops = [fomalhaut, sky[1].points[1], fomalhaut, sky[2].points[2]];
  const [x0, y0] = stops[index % stops.length];
  const [x1, y1] = stops[(index + 1) % stops.length];
  let lead = phase;
  if (name === 'stutter') {
    lead += Math.sin(progress * cue.repeats * Math.PI * 2) * .085 * Math.sin(phase * Math.PI);
  }
  if (name === 'rush') lead += (1 - phase) * (1 - (1 - progress) ** 4);
  if (name === 'paid') lead += (1 - phase) * Math.sin(progress * Math.PI) * .42;
  // Shrink the tail on arrival, keeping the leader on the chart when the line changes.
  for (let i = count - 1; i >= 0; i--) {
    if (name === 'headless' && i === 0) continue;
    const t = lead - i / (count - 1) * .31 * Math.sin(Math.PI * lead);
    const u = t * t * (3 - 2 * t);
    const arc = Math.sin(Math.PI * u) * bend * Math.min(width, height);
    const x = x0 + (x1 - x0) * u + arc;
    const y = y0 + (y1 - y0) * u - arc * .6;
    ctx.fillStyle = i === 0 ? bright : red;
    ctx.globalAlpha = (1 - i / count * .75) * Math.min(1, Math.sin(Math.PI * lead) * 5);
    star(ctx, x, y, size * (i === 0 ? 11 : 7 - i * .42));
  }
}

export default function StarField({ song, time, cue }) {
  const ref = useRef(null);
  const [bounds, setBounds] = useState(null);
  const sky = useMemo(() => bounds && projectSky(bounds.width, bounds.height), [bounds]);
  const times = useMemo(() => flightTimes(song, routes[song.id].period), [song]);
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
    draw(ctx, width, height, song.id, time, cue, sky, times);
  }, [bounds, song, time, cue, sky, times]);
  return <canvas ref={ref} className="song-stars" />;
}
