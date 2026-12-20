// J2000 right ascension and declination in degrees. Each figure is projected
// separately so its proportions survive portrait and landscape layouts.
// Source: https://github.com/ofrohn/d3-celestial/blob/master/data/constellations.lines.json
const figures = [
  { name: 'Piscis Austrinus', x: .71, y: .15, span: .39,
    stars: [[-15.5873,-29.6222],[-16.0129,-32.5396],[-16.8686,-32.8755],[-22.1236,-32.3461],
      [-27.9041,-32.9885],[-33.7633,-33.0258],[-33.066,-30.8983],[-19.8361,-27.0436]],
    lines: [[0,1,2,3,4,5,6,4,7,0]] },
  { name: 'Phoenix', x: .2, y: .824, span: .245,
    stars: [[6.571,-42.306],[16.521,-46.7184],[22.0914,-43.3182],[22.8129,-49.0727],
      [17.0962,-55.2458],[2.3527,-45.7474]],
    lines: [[0,1,2,3,4,1,5,0]] },
  { name: 'Grus', x: .813, y: .817, span: .19,
    stars: [[-14.78,-52.7541],[-17.8613,-51.3169],[-19.3331,-46.8846],[-22.5607,-43.7492],
      [-27.9417,-46.961],[-22.6826,-43.4956],[-26.0962,-41.3467],[-28.4713,-39.5434],[-31.5178,-37.3649]],
    lines: [[0,1,2,3,4,2],[5,6,7,8]] },
];

export function projectSky(width, height) {
  return figures.map(({ name, x, y, span, stars, lines }) => {
    const ra = stars.map(p => p[0]);
    const dec = stars.map(p => p[1]);
    const midRa = (Math.min(...ra) + Math.max(...ra)) / 2;
    const midDec = (Math.min(...dec) + Math.max(...dec)) / 2;
    const scale = Math.min(width, height) * span / (Math.max(...ra) - Math.min(...ra));
    const points = stars.map(([a, d]) => [
      width * x + (midRa - a) * scale,
      height * y + (midDec - d) * scale / Math.cos(midDec * Math.PI / 180),
    ]);
    return { name, points, lines };
  });
}

// Arrive at a star on the first word of each line. Fill long instrumental
// passages with evenly spaced flights, ending exactly on the next vocal.
export function flightTimes(song, period) {
  const times = [0];
  for (const end of [...song.lyrics.map(line => line.words[0].start), song.duration]) {
    const start = times.at(-1);
    if (end - start < .66) continue;
    const steps = Math.max(1, Math.round((end - start) / period));
    for (let i = 1; i < steps; i++) times.push(start + (end - start) * i / steps);
    times.push(end);
  }
  return times;
}

export function flightAt(times, time) {
  const index = Math.min(times.length - 2, Math.max(0, times.findLastIndex(t => t <= time)));
  const progress = (time - times[index]) / (times[index + 1] - times[index]);
  return { index, progress: Math.max(0, Math.min(1, progress)) };
}

// A shared velocity at each waypoint keeps the curve smooth even when
// successive vocal phrases have different lengths.
export function flightPath(sky, times, width, height, bend) {
  const [fish, phoenix, crane] = sky.map(shape => shape.points);
  return times.map((time, i) => {
    const turn = i * 2.39996323;
    const group = i % 2 === 0 ? fish : Math.sin(turn) > 0 ? phoenix : crane;
    const point = group === fish && Math.cos(turn) > -.4 ? fish[0]
      : group[Math.floor(group.length * ((i * .618033989) % 1))];
    const duration = Math.max(time - (times[i-1] ?? time), (times[i+1] ?? time) - time);
    const speed = (.38 + .13 * Math.sin(turn)) / duration;
    const direction = Math.cos(turn * .73) > 0 ? 1 : -1;
    const figure = group === fish ? 0 : group === phoenix ? 1 : 2;
    return { point, figure, star: group.indexOf(point), velocity: [direction * width * speed, height * speed * bend * Math.sin(turn)] };
  });
}

export function flightPoint(path, times, time, sky) {
  const { index, progress: t } = flightAt(times, time);
  const a = path[index];
  const b = path[index + 1];
  const dt = times[index + 1] - times[index];
  const u = t * t * (3 - 2 * t);
  const start = sky ? sky[a.figure].points[a.star] : a.point;
  const end = sky ? sky[b.figure].points[b.star] : b.point;
  return start.map((v, axis) => v + (end[axis] - v) * u +
    dt * t * (1 - t) * ((1 - t) * a.velocity[axis] - t * b.velocity[axis]));
}

export function smooth(t) {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}
