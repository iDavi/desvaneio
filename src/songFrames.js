import { lyricEffect } from './lyricEffects.js';
import { smooth } from './sky.js';

// Cut photographs against the recording clock so a seek reproduces the same frame.
export const photos = {
  csirac: [100, 206, 304, 418, 500, 406],
  'when-you-sleep': [200, 304, 404],
  infohazard: [404, 302, 406, 100],
  'somebody-pay-nina': [402, 418],
};

export function photoFrame(id, time, gap, index, cue) {
  const codes = photos[id];
  if (['silence', 'candle', 'storm', 'scatter', 'screen', 'orbit', 'away'].includes(cue?.name)) return null;
  if (cue?.name === 'paid') {
    return { code: 402, x: 76, y: 26, width: 18, copies: Math.min(3, 1 + Math.floor(cue.age * 6)) };
  }
  if (id === 'when-you-sleep') {
    const hold = Math.floor(time / 20);
    return { code: codes[hold % codes.length], x: 50, y: 50,
      width: gap ? 43 : 32, shift: time % 20 > 17 ? 3 : 0 };
  }
  if (id === 'somebody-pay-nina') {
    const beat = Math.floor(time * 135 / 60);
    if (!gap) return null;
    const steps = 4 - Math.abs(4 - beat % 8);
    return { code: beat % 32 === 31 ? 418 : 402, x: 23 + steps * 13,
      y: 44 + steps * 7 + 6 * Math.sin(beat * .81), width: 27, copies: steps + 1 };
  }
  if (id === 'infohazard') {
    const cut = Math.floor(time * 148 / 120);
    if (!gap && index >= 8 && cut % 4 !== 0) return null;
    const depth = 1 - Math.cos(cut * 1.31);
    return { code: codes[Math.floor(cut / 4) % codes.length], x: 50, y: 50,
      width: 24 + 6 * Math.cos(cut * .76), zoom: 1 + depth * 1.1 };
  }
  const beat = Math.floor(time * 145 / 60);
  if (!gap && beat % 8 !== 5) return null;
  return { code: codes[Math.floor(beat * 1.618) % codes.length], x: 50 + 21 * Math.sin(beat * 2.4),
    y: gap ? 50 + 11 * Math.cos(beat * 1.73) : 16, width: gap ? 31 + 10 * Math.cos(beat * 1.12) : 14 };
}


// Collect only the instants at which a photo can change. Playback and seeking
// then use the same short overlap between successive exposures.
export function photoTimeline(song) {
  const interval = { csirac: 60/145, infohazard: 120/148, 'when-you-sleep': 20, 'somebody-pay-nina': 60/135 }[song.id];
  const cuts = new Set();
  for (let i = 0; i * interval < song.duration; i++) {
    cuts.add(i * interval);
    if (song.id === 'when-you-sleep') cuts.add(i * interval + 17);
  }
  for (const line of song.lyrics) {
    cuts.add(line.start);
    cuts.add(line.end);
    for (const word of line.words) {
      cuts.add(word.start);
      const cue = lyricEffect(song, word.start);
      if (cue?.name === 'paid') {
        cuts.add(word.start + 1/6);
        cuts.add(word.start + 2/6);
      }
      if (cue) cuts.add(cue.end);
    }
  }
  const frames = [];
  for (const start of [...cuts].sort((a,b) => a-b)) {
    const t = start + .000001;
    const index = song.lyrics.findIndex(line => t >= line.start && t < line.end);
    const gap = index < 0 || t < song.lyrics[index].words[0].start;
    const frame = photoFrame(song.id, t, gap, index, lyricEffect(song, t));
    const key = JSON.stringify(frame);
    if (key !== frames.at(-1)?.key) frames.push({ start, frame, key });
  }
  return frames;
}

export function photoLayers(frames, time, fade) {
  const layers = [];
  let remaining = 1;
  for (let i = frames.findLastIndex(f => f.start <= time); i >= 0 && remaining > 0; i--) {
    const { start, frame } = frames[i];
    const amount = i === 0 ? 1 : smooth((time - start) / fade);
    if (frame && amount > 0) layers.unshift({ start, frame, opacity: remaining * amount });
    remaining *= 1 - amount;
  }
  return layers;
}
