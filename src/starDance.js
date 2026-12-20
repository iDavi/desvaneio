import beats from './song-beats.json' with { type: 'json' };
import { smooth } from './sky.js';

// A small vertical accent under the word. The lyric timing controls its
// horizontal position, even when a vocal comes in between beats.
export function lyricStar(id, lyrics, time) {
  const { words, active, end } = lyrics;
  const word = words[active];
  if (!word) return null;
  const until = words[active + 1]?.start ?? end;
  const progress = smooth((time - word.start) / (until - word.start));
  const { bpm, offset, levels } = beats[id];
  const eighth = (time - offset) * bpm / 30;
  const index = Math.floor(eighth);
  const phase = eighth - index;
  const bass = parseInt(levels[2 * index] ?? '0', 16) / 15;
  const treble = parseInt(levels[2 * index + 1] ?? '0', 16) / 15;
  const hit = smooth(phase / .32) * smooth((1 - phase) / .68);
  const lift = {
    infohazard: 3 * bass + treble,
    csirac: 2.5 * treble,
    'somebody-pay-nina': 3 * (index % 2 ? treble : bass),
    'when-you-sleep': bass + .3 * treble,
  }[id];
  return { progress, bounce: hit * lift };
}
