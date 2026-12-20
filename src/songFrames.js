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
    return { code: beat % 32 === 31 ? 418 : 402, x: 23 + (beat % 5) * 13,
      y: gap ? 40 + (beat % 4) * 7 : 20, width: gap ? 27 : 14, copies: gap ? beat % 5 + 1 : 1 };
  }
  if (id === 'infohazard') {
    const cut = Math.floor(time * 148 / 120);
    if (!gap && index >= 8 && cut % 4 !== 0) return null;
    return { code: codes[Math.floor(cut / 4) % codes.length], x: 50, y: 50,
      width: cut % 4 === 3 ? 15 : 33, zoom: [1, 1.8, 3.2, 1][cut % 4] };
  }
  const beat = Math.floor(time * 145 / 60);
  if (!gap && beat % 8 !== 5) return null;
  return { code: codes[beat % codes.length], x: [32, 68, 50][beat % 3],
    y: gap ? 50 : 16, width: gap ? [21, 21, 44][beat % 3] : 14 };
}
