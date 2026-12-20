// Start each gesture on the sung word. Reprises use their own word timings.
const gestures = {
  csirac: { closer: 'gather', candle: 'candle', storm: 'storm', everywhere: 'scatter', noise: 'scatter' },
  'when-you-sleep': { sleep: 'sleep', down: 'down', away: 'away' },
  infohazard: { dream: 'orbit', screen: 'screen', without: 'headless', fast: 'rush' },
  'somebody-pay-nina': { nothing: 'silence', nothin: 'silence', paid: 'paid', if: 'stutter' },
};

export function lyricEffect(song, time) {
  const index = song.lyrics.findLastIndex(line => line.start <= time);
  const line = song.lyrics[index];
  if (!line || time > line.end + 2) return null;
  for (let i = line.words.length - 1; i >= 0; i--) {
    const word = line.words[i];
    if (word.start > time) continue;
    const key = word.text.toLowerCase().match(/[a-z]+/)?.[0];
    const name = gestures[song.id][key];
    if (!name) continue;
    const age = time - word.start;
    const duration = name === 'stutter' ? word.end - word.start : line.end - word.start;
    const linger = { down: 1, away: 2, orbit: 1.2, screen: 1.2, scatter: 1, paid: .35 }[name] ?? 0;
    if (age >= duration + linger) return null;
    return { name, age, progress: Math.min(1, age / duration), repeats: word.text.split('-').length };
  }
  return null;
}
