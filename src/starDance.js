import beats from './song-beats.json' with { type: 'json' };
import { smooth } from './sky.js';

const tau = Math.PI * 2;

// Read the recording clock directly. A seek, pause or dropped frame cannot
// shift the next step relative to the audio.
export function danceAt(id, time) {
  const { bpm, offset, levels } = beats[id];
  const beat = (time - offset) * bpm / 60;
  const eighth = Math.floor(beat * 2);
  const phase = beat * 2 - eighth;
  function level(i, band) {
    const digit = levels[i * 2 + band];
    return digit ? parseInt(digit, 16) / 15 : 0;
  }

  // Compress on the kick, then lift on the following eighth note.
  const kick = level(eighth, 0);
  const snap = level(eighth, 1);
  const hit = smooth(phase / .28) * smooth((1 - phase) / .72);
  const energy = i => .64 * level(i, 0) + .36 * level(i, 1);
  const strength = energy(eighth - 1) + (energy(eighth) - energy(eighth - 1)) * smooth(phase);
  const side = Math.cos(beat * Math.PI);
  const lift = -Math.sin(beat * tau - .7);
  const accent = hit * (kick * .65 + snap * .35);

  switch (id) {
    case 'infohazard': {
      // Alternate weight between feet, then turn through the louder bars.
      const turn = Math.sin(beat * tau / 8);
      const sway = Math.tanh(1.6 * side) * strength;
      return { x: sway * (1.3 + turn * .42), y: .68 * strength * lift + accent * .95,
        angle: .18 * sway + .09 * turn * strength, accent };
    }
    case 'csirac':
      return { x: Math.sin(beat * Math.PI) * strength * .55, y: hit * snap - .65 * strength,
        angle: side * .11 * strength, accent };
    case 'somebody-pay-nina':
      return { x: side * (.5 * strength + .76 * accent), y: .75 * kick * hit - .85 * snap * hit,
        angle: side * .16 * accent, accent };
    case 'when-you-sleep': {
      const wave = beat * tau / 8;
      const swell = (energy(eighth - 1) + energy(eighth - 2) + energy(eighth - 3) +
        (energy(eighth) - energy(eighth - 3)) * smooth(phase)) / 3;
      return { x: Math.sin(wave) * swell, y: Math.cos(wave * 2) * swell * .65 + .15 * accent,
        angle: .06 * Math.cos(wave) * swell, accent: accent * .35 };
    }
  }
}

// Move each figure as a unit so its connecting lines remain attached.
export function danceSky(sky, id, time, unit) {
  return sky.map((shape, i) => {
    const move = danceAt(id, time - [0, .062, .112][i]);
    const [cx, cy] = shape.points[0];
    const direction = i === 1 ? -1 : 1;
    const angle = move.angle * direction * .8;
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    const points = shape.points.map(([x,y]) => [
      cx + (x-cx)*cos - (y-cy)*sin + direction * move.x * unit,
      cy + (x-cx)*sin + (y-cy)*cos + move.y * unit,
    ]);
    return { ...shape, points, accent: move.accent };
  });
}
