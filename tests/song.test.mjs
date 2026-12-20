import test from 'node:test';
import assert from 'node:assert/strict';
import {visibleLyrics} from '../src/songTimeline.js';
const phrases=[
 {start:1,end:4,words:[{text:'one',start:1,end:1.5},{text:'two',start:2,end:2.5}]},
 {start:5,end:8,words:[{text:'three',start:5,end:5.5},{text:'four',start:6,end:6.5}]},
];
test('lyrics reserve the whole line and track the active word after a seek', () => {
 assert.equal(visibleLyrics(phrases,0),null);
 assert.equal(visibleLyrics(phrases,1.2).words.length,2);
 assert.equal(visibleLyrics(phrases,1.2).active,0);
 assert.equal(visibleLyrics(phrases,3).active,1);
 assert.equal(visibleLyrics(phrases,4.5),null);
 assert.equal(visibleLyrics(phrases,7).index,1);
 assert.equal(visibleLyrics(phrases,1.2).active,0);
 assert.equal(visibleLyrics(phrases,8),null);
});

test('the song cues are ordered, stay inside the recording, and leave the instrumental break empty',async()=>{
 const {readFile}=await import('node:fs/promises');
 const cues=JSON.parse(await readFile(new URL('../src/csirac-lyrics.json',import.meta.url),'utf8'));
 assert(cues.length>50);
 let end=0;
 for(const phrase of cues){
  assert(phrase.start>=end);assert(phrase.end>phrase.start&&phrase.end<=201.931);end=phrase.end;
  assert(phrase.words.length>0);let previous=phrase.start;
  for(const word of phrase.words){
   assert(word.text.trim());assert(word.start>=previous&&word.start>=phrase.start);
   assert(word.end>word.start&&word.end<=phrase.end);previous=word.start;
  }
 }
 assert.equal(visibleLyrics(cues,130),null);
 assert.equal(visibleLyrics(cues,201.931),null);
});

test('all four recordings have equal chances and matching assets', async () => {
 const { chooseSong, songs } = await import('../src/songs.js');
 const { access } = await import('node:fs/promises');
 const ids = ['csirac', 'when-you-sleep', 'infohazard', 'somebody-pay-nina'];
 assert.deepEqual(songs.map(song => song.id), ids);
 for (const [i, song] of songs.entries()) {
  for (const offset of [0, 0.999999]) {
   assert.equal(chooseSong(songs, () => (i + offset) / songs.length), song);
  }
  await access(new URL(`../public/audio/${song.id}.m4a`, import.meta.url));
  await access(new URL(`../public/images/${song.id}-cover.jpg`, import.meta.url));
  assert(song.lyrics.length > 0);
  let end = 0;
  for (const phrase of song.lyrics) {
   assert(phrase.start >= end && phrase.end <= song.duration);
   assert(visibleLyrics(song.lyrics, phrase.words[0].start).active >= 0);
   end = phrase.end;
  }
 }
});

test('MBV cues follow the recording and leave instrumental passages empty', async () => {
 const {readFile} = await import('node:fs/promises');
 const cues = JSON.parse(await readFile(new URL('../src/when-you-sleep-lyrics.json', import.meta.url), 'utf8'));
 assert.equal(cues.length, 27);
 let end = 0;
 for (const phrase of cues) {
  assert(phrase.start >= end && phrase.end > phrase.start && phrase.end <= 251.88);
  end = phrase.end;
  assert(phrase.words.length > 0);
  let previous = phrase.start;
  for (const word of phrase.words) {
   assert(word.text.trim());
   assert(word.start >= previous && word.start >= phrase.start);
   assert(word.end > word.start && word.end <= phrase.end);
   previous = word.end;
  }
 }
 for (const time of [0, 20, 70, 140, 220, 251.88]) assert.equal(visibleLyrics(cues,time),null);
 assert(visibleLyrics(cues,35));
 assert(visibleLyrics(cues,175));
});

test('MBV problem phrases and the returning verse follow the vocal entries', async () => {
 const { readFile } = await import('node:fs/promises');
 const cues = JSON.parse(await readFile(new URL('../src/when-you-sleep-lyrics.json', import.meta.url), 'utf8'));
 assert.equal(visibleLyrics(cues, 60.5), null);
 const current = visibleLyrics(cues, 62.6);
 assert.deepEqual(current.words.slice(0,current.active+1).map(w => w.text), ['When', 'you', 'walk']);
 assert.equal(visibleLyrics(cues, 112).words.at(-1).text, 'hair');
 assert.equal(visibleLyrics(cues, 142), null);
 assert.equal(visibleLyrics(cues, 143.2).words[0].text, 'When');
 assert.equal(visibleLyrics(cues, 146.6).index, 19);
 assert.equal(visibleLyrics(cues, 173.5).index, 26);
 assert.equal(visibleLyrics(cues, 177), null);
});

test('the chart keeps all three figures in frame and preserves their proportions', async () => {
 const { projectSky } = await import('../src/sky.js');
 for (const [w,h] of [[390,670],[1090,660],[320,480],[800,260]]) {
  const sky = projectSky(w,h);
  assert.deepEqual(sky.map(f => f.name), ['Piscis Austrinus', 'Phoenix', 'Grus']);
  for (const {points,lines} of sky) {
   for (const [x,y] of points) assert(x > 0 && x < w && y > 0 && y < h);
   for (const i of lines.flat()) assert(points[i]);
  }
  const [fomalhaut, next] = sky[0].points;
  assert(fomalhaut[0] < next[0] && fomalhaut[1] < next[1]);
  const slope = (next[1] - fomalhaut[1]) / (next[0] - fomalhaut[0]);
  assert(Math.abs(slope - 7.91) < .1);
 }
});

test('the star follows every sung word and never shares a line with a photo', async () => {
 const { songs } = await import('../src/songs.js');
 const { lyricStar } = await import('../src/starDance.js');
 const { instrumentalPhoto } = await import('../src/songFrames.js');
 for (const song of songs) {
  for (const line of song.lyrics) {
   for (const [i, word] of line.words.entries()) {
    const next = line.words[i + 1]?.start ?? line.end;
    if (next <= word.start) continue;
    const time = (word.start + next) / 2;
    const lyrics = visibleLyrics(song.lyrics, time);
    assert.equal(lyrics.active, i);
    const marker = lyricStar(song.id, lyrics, time);
    assert(Math.abs(marker.progress - .5) < .0001);
    assert(marker.bounce >= 0 && marker.bounce <= 4);
    assert.equal(instrumentalPhoto(song, time), null);
   }
  }
 }
});

test('instrumentals hold one still and fade out before the next phrase', async () => {
 const { songs } = await import('../src/songs.js');
 const { instrumentalPhoto } = await import('../src/songFrames.js');
 const song = songs.find(s => s.id === 'when-you-sleep');
 assert.deepEqual(instrumentalPhoto(song, 120), instrumentalPhoto(song, 140));
 assert(instrumentalPhoto(song, 120).opacity === 1);
 assert(instrumentalPhoto(song, 143.05).opacity < .1);
 assert.equal(instrumentalPhoto(song, 143.2), null);
});

test('Somebody Pay Nina tracks the repeated vocal sample and the chopped ending', async () => {
 const { songs } = await import('../src/songs.js');
 const { lyrics } = songs.find(s => s.id === 'somebody-pay-nina');
 function wordAt(time) {
  const line = visibleLyrics(lyrics, time);
  return line?.words[line.active]?.text;
 }
 assert.equal(wordAt(14.95), undefined);
 assert.equal(wordAt(16.05), 'say');
 for (const n of [0,2,3,4,5,7,8]) {
  const shift = n * 32 * 60 / 135;
  assert.equal(wordAt(18.65 + shift), 'song');
  assert.equal(wordAt(19.65 + shift), 'paid');
  assert.equal(wordAt(23.13 + shift), 'day');
 }
 const stutter = visibleLyrics(lyrics, 28.3);
 assert.equal(stutter.words.filter(w => w.text === 'if').length, 5);
 assert.equal(visibleLyrics(lyrics, 29.2).active, 5);
 assert.equal(wordAt(29.39), "I've");
 assert.equal(wordAt(115.45), 'Say');
 assert.equal(wordAt(143.6), "nothin'");
 assert.equal(wordAt(144.15), undefined);
});
