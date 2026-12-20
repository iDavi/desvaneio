// Keep space for the entire phrase so later words never shift the earlier ones.
export function visibleLyrics(phrases, time) {
  const index = phrases.findIndex(phrase => time >= phrase.start && time < phrase.end);
  if (index < 0) return null;
  const phrase = phrases[index];
  const active = phrase.words.findLastIndex(word => word.start <= time);
  return { index, active, words: phrase.words, end: phrase.end };
}
