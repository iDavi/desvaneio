import { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { danceAt, danceSky } from './starDance';
import { lyricEffect } from './lyricEffects';
import { flightAt, flightPoint, flightPath, flightTimes, projectSky, smooth } from './sky';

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

function constellations(ctx, sky, size, light, pulse, solitary) {
  ctx.strokeStyle = red;
  ctx.lineWidth = 1;
  for (const [j, { points, lines, accent }] of sky.entries()) {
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
      star(ctx, x, y, size * (fomalhaut ? 14 + 5 * pulse + 4 * accent : (i % 3 === 0 ? 6 : 4) + 2 * accent));
    });
  }
}

// Each point samples the same trajectory slightly earlier in the recording.
// A tail can span two phrases without collapsing at the boundary.
function trailPoint(song, time, path, times, width, height, sky) {
  const cue = lyricEffect(song, time);
  const { name, weight = 0, progress } = cue ?? {};
  let offset = 0;
  if (name === 'stutter') offset = Math.sin(progress * cue.repeats * Math.PI * 2) * .09;
  if (name === 'rush') offset = .12;
  if (name === 'paid') offset = Math.sin(progress * Math.PI) * .14;
  const clock = time + offset * weight;
  const { progress: phase } = flightAt(times, clock);
  const move = danceAt(song.id, time);
  const step = Math.sin(Math.PI * phase) ** 2;
  const reach = Math.min(width, height) * .052 * step;
  const point = flightPoint(path, times, clock, sky);
  const x = point[0] + reach * move.x;
  const y = point[1] + reach * move.y;
  if (name !== 'orbit' && name !== 'screen') return [x, y];
  const t = fraction(time * 148 / 360 + .024 * move.x);
  const a = t * Math.PI * 2;
  const targetX = name === 'orbit' ? .5 + .39 * Math.cos(a) : .1 + .8 * Math.max(0, Math.min(1, 4*t, 3-4*t));
  const targetY = name === 'orbit' ? .5 + .34 * Math.sin(a) : .15 + .7 * Math.max(0, Math.min(1, 4*t-1, 4-4*t));
  return [x + weight * (targetX * width - x), y + weight * (targetY * height - y)];
}

function draw(ctx, width, height, song, time, cue, chart, times, path) {
  const { name, age, progress, weight = 0 } = cue ?? {};
  const { period, count } = routes[song.id];
  const size = Math.min(1.35, Math.max(.75, width / 1000));
  const cycle = time / period;
  const unit = Math.min(width, height) * .029;
  const dance = danceAt(song.id, time);
  const sky = danceSky(chart, song.id, time, unit);

  ctx.clearRect(0, 0, width, height);
  const quiet = name === 'silence' || name === 'candle';
  const spread = name === 'gather' ? 1 - .94 * progress :
    name === 'scatter' ? Math.min(1, age * 1.6) : 1;
  const dim = name === 'sleep' ? 1 - .94 * progress : name === 'away' ? 1 - progress : 1;
  // A few bright points drift faster than the distant stars.
  const total = Math.min(270, Math.ceil(width * height / 5500));
  for (let i = 1; i <= total; i++) {
    const near = i % 11 === 0;
    let x = fraction(i * .754877666 + cycle * (near ? .018 : .003));
    let y = fraction(i * .569840296);
    ctx.fillStyle = red;
    const alpha = .42 + .28 * Math.sin(i * 7 + cycle * 2);
    const depth = near ? 1 : .16;
    const dx = unit * depth * dance.x * (i % 2 ? 1 : -1);
    const dy = unit * depth * dance.y;
    const base = () => star(ctx, width * x + dx, height * y + dy, near ? (4 + dance.accent * 2) * size : 1 + i % 2);
    const alternate = quiet || ['storm', 'down', 'away', 'gather', 'scatter'].includes(name);
    ctx.globalAlpha = alpha * (alternate ? 1 - weight : 1 - weight * (1 - dim));
    base();
    if (!alternate || quiet) continue;
    ctx.globalAlpha = alpha * weight * dim;
    if (name === 'storm') {
      x = fraction(x - age * (near ? 2 : 1.2));
      y = fraction(y + age * .85);
      ctx.strokeStyle = ctx.fillStyle;
      ctx.beginPath();
      ctx.moveTo(width * x, height * y);
      ctx.lineTo(width * (x + (near ? .065 : .025)), height * (y - (near ? .028 : .018)));
      ctx.stroke();
    }
    if (name === 'down') y += .75 * progress ** 2;
    if (name === 'away') x += .65 * progress ** 2;
    star(ctx, width * (.5 + (x - .5) * spread), height * (.5 + (y - .5) * spread),
      near ? 4 * size : 1 + i % 2);
  }

  const [hx, hy] = trailPoint(song, time, path, times, width, height, sky);
  const [fx, fy] = sky[0].points[0];
  const pulse = 1 - smooth(Math.hypot(hx - fx, hy - fy) / (size * 85));
  const light = quiet ? 0 : name === 'storm' ? .24 : name === 'down' ? 1 - progress : dim * spread;
  constellations(ctx, sky, size, 1 - weight * (1 - light), pulse, false);
  if (name === 'candle') constellations(ctx, sky, size, weight, .5 + .35 * Math.sin(age * 23), true);

  const hide = quiet || ['storm', 'gather', 'scatter', 'sleep', 'down', 'away'].includes(name);
  const shape = name === 'orbit' || name === 'screen' ? weight : 0;
  const length = count + (24 - count) * shape;
  const delay = period * .22 / count;
  for (let i = Math.ceil(length) - 1; i >= 0; i--) {
    const sample = time - i * (delay + (.092 - delay) * shape);
    if (sample < 0) continue;
    const [x, y] = trailPoint(song, sample, path, times, width, height, sky);
    const fade = hide || (name === 'headless' && i === 0) ? 1 - weight : 1;
    ctx.fillStyle = i === 0 ? bright : red;
    ctx.globalAlpha = fade * (1 - i / length) * smooth(sample / .2) * smooth((song.duration - time) / .75);
    star(ctx, x, y, size * (i === 0 ? 12 + dance.accent * 5 : 7 - i / length * 4));
  }
}

export default function StarField({ song, time, cue }) {
  const ref = useRef(null);
  const [bounds, setBounds] = useState(null);
  const sky = useMemo(() => bounds && projectSky(bounds.width, bounds.height), [bounds]);
  const times = useMemo(() => flightTimes(song, routes[song.id].period), [song]);
  const path = useMemo(() => sky && flightPath(sky, times, bounds.width, bounds.height, routes[song.id].bend),
    [sky, times, bounds, song]);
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
    draw(ctx, width, height, song, time, cue, sky, times, path);
  }, [bounds, song, time, cue, sky, times, path]);
  return <canvas ref={ref} className="song-stars" />;
}
