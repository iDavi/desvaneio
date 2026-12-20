import csiracLyrics from './csirac-lyrics.json' with { type: 'json' };
import whenYouSleepLyrics from './when-you-sleep-lyrics.json' with { type: 'json' };
import infohazardLyrics from './infohazard-lyrics.json' with { type: 'json' };
import somebodyPayNinaLyrics from './somebody-pay-nina-lyrics.json' with { type: 'json' };

// LRCLIB 26193024 and 31226351. Somebody Pay Nina follows the vocal edits at 135 BPM.
export const songs = [
  { id: 'csirac', title: 'CSIRAC', artist: 'Ninajirachi', duration: 201.931, lyrics: csiracLyrics },
  { id: 'when-you-sleep', title: 'When You Sleep', artist: 'my bloody valentine', duration: 251.88, lyrics: whenYouSleepLyrics, startTime: whenYouSleepLyrics[0].words[0].start },
  { id: 'infohazard', title: 'Infohazard', artist: 'Ninajirachi', duration: 273.879, lyrics: infohazardLyrics },
  { id: 'somebody-pay-nina', title: 'Somebody Pay Nina', artist: '1tbsp feat. Ninajirachi', duration: 144.737, lyrics: somebodyPayNinaLyrics },
];

// Pick once when SongRoom mounts; playback and scroll keep the same track.
export function chooseSong(songs, random = Math.random) {
  return songs[Math.floor(random() * songs.length)];
}
