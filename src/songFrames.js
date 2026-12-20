import { smooth } from './sky.js';

export const photos = {
  csirac: [100, 206, 304, 418, 500, 406],
  'when-you-sleep': [200, 304, 404],
  infohazard: [100, 302, 404, 406],
  'somebody-pay-nina': [402, 418],
};

// Leave the vocals clear. Even a long instrumental gets just one still.
export function instrumentalPhoto(song, time) {
  const i = song.lyrics.findLastIndex(line => line.end <= time);
  const start = song.lyrics[i]?.end ?? 0;
  const end = song.lyrics[i + 1]?.start ?? song.duration;
  if (end - start < 3 || time >= end) return null;
  const codes = photos[song.id];
  return {
    code: codes[(i + 1) % codes.length],
    opacity: smooth(Math.min(time - start, end - time) / .6),
  };
}
