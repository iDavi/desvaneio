import test from 'node:test';
import assert from 'node:assert/strict';
import {visibleLyrics,wordPosition} from '../src/songTimeline.js';
const phrases=[
 {start:1,end:4,words:[{text:'one',start:1,end:1.5},{text:'two',start:2,end:2.5}]},
 {start:5,end:8,words:[{text:'three',start:5,end:5.5},{text:'four',start:6,end:6.5}]},
];
test('lyrics follow playback time, clear in gaps, and restore correctly when seeking backward',()=>{
 assert.equal(visibleLyrics(phrases,0),null);
 assert.deepEqual(visibleLyrics(phrases,1.2).words.map(w=>w.text),['one']);
 assert.deepEqual(visibleLyrics(phrases,3).words.map(w=>w.text),['two']);
 assert.equal(visibleLyrics(phrases,4.5),null);
 assert.equal(visibleLyrics(phrases,7).index,1);
 assert.deepEqual(visibleLyrics(phrases,1.2).words.map(w=>w.text),['one']);
 assert.equal(visibleLyrics(phrases,8),null);
});
test('readable rows reserve future words and reduced motion always uses rows',()=>{
 const row=visibleLyrics(phrases,5.1);assert(row.row);
 assert.equal(row.words.length,2);assert(row.words[0].visible);assert(!row.words[1].visible);
 assert(visibleLyrics(phrases,1.1,true).row);
});
test('word positions repeat deterministically and use distinct safe cells',()=>{
 for(let p=0;p<30;p++){
  const cells=new Set();
  for(let w=0;w<9;w++){
   const pos=wordPosition(p,w);assert.deepEqual(pos,wordPosition(p,w));
   assert(pos.x>=14&&pos.x<=86);assert(pos.y>=26&&pos.y<=74);
   cells.add(`${Math.round((pos.x-18)/32)},${Math.round((pos.y-30)/20)}`);
  }
  assert.equal(cells.size,9);
 }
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
   assert(visibleLyrics(song.lyrics, phrase.words[0].start).words[0].visible);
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
 assert.deepEqual(visibleLyrics(cues, 62.6).words.map(w => w.text), ['When', 'you', 'walk']);
 assert.equal(visibleLyrics(cues, 112).words.at(-1).text, 'hair');
 assert.equal(visibleLyrics(cues, 142), null);
 assert.equal(visibleLyrics(cues, 143.2).words[0].text, 'When');
 assert.equal(visibleLyrics(cues, 146.6).index, 19);
 assert.equal(visibleLyrics(cues, 173.5).index, 26);
 assert.equal(visibleLyrics(cues, 177), null);
});

test('photo cuts follow playback, including after a backward seek', async () => {
 const { photoFrame } = await import('../src/songFrames.js');
 const nina = time => photoFrame('somebody-pay-nina', time, true);
 const first = nina(0);
 assert.equal(first.code, 402);
 assert.equal(nina(1.9).copies, 5);
 assert.deepEqual(nina(0), first);
 const still = time => photoFrame('when-you-sleep', time, true);
 assert.deepEqual(still(121), still(136));
 assert.equal(still(138).shift, 3);
 assert.notEqual(still(141).code, still(138).code);
 assert.equal(photoFrame('csirac', 0, false), null);
 assert(photoFrame('csirac', 2.2, false));
 const cat = time => photoFrame('infohazard', time, true);
 assert.deepEqual(cat(0), cat(1));
 assert.equal(cat(0).width, cat(7).width);
 assert.notEqual(cat(0).code, cat(7).code);
});

test('gestures start on sung words and reset on a seek', async () => {
 const { songs } = await import('../src/songs.js');
 const { lyricEffect } = await import('../src/lyricEffects.js');
 const cue = (id, time) => lyricEffect(songs.find(s => s.id === id), time)?.name;
 assert.equal(cue('csirac', 4.5), 'candle');
 assert.equal(cue('csirac', 5.98), 'storm');
 assert.equal(cue('csirac', 4.96), 'candle');
 assert.equal(cue('csirac', 12.3), 'scatter');
 assert.equal(cue('when-you-sleep', 46.65), 'sleep');
 assert.equal(cue('when-you-sleep', 62.84), 'away');
 assert.equal(cue('when-you-sleep', 70), undefined);
 assert.equal(cue('infohazard', 59.1), 'orbit');
 assert.equal(cue('infohazard', 65.33), 'screen');
 assert.equal(cue('somebody-pay-nina', 16), 'silence');
 assert.equal(cue('somebody-pay-nina', 20.38), undefined);
 assert.equal(cue('somebody-pay-nina', 20.39), 'paid');
 assert.equal(cue('somebody-pay-nina', 28.5), 'stutter');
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

test('shooting star reaches a stop on vocal entries and restores its phase after seeking', async () => {
 const { flightTimes, flightAt } = await import('../src/sky.js');
 const { songs } = await import('../src/songs.js');
 for (const song of songs) {
  const times = flightTimes(song, 2);
  assert.equal(times[0], 0);
  assert.equal(times.at(-1), song.duration);
  assert(times.every((t,i) => i === 0 || t > times[i-1]));
  const first = song.lyrics.find(line => line.words[0].start > 1).words[0].start;
  assert.equal(flightAt(times,first).progress, 0);
  assert(flightAt(times,first - .01).progress > .98);
  assert.equal(flightAt(times,first).progress, 0);
 }
});

test('shooting star carries its velocity through every waypoint, including old loop boundaries', async () => {
 const { flightPath, flightPoint, flightTimes, projectSky } = await import('../src/sky.js');
 const { songs } = await import('../src/songs.js');
 const sky = projectSky(390, 670);
 for (const song of songs) {
  const times = flightTimes(song, 2);
  const path = flightPath(sky, times, 390, 670, .1);
  const delta = .00001;
  for (const t of times.slice(1, -1)) {
   const before = flightPoint(path, times, t - delta);
   const at = flightPoint(path, times, t);
   const after = flightPoint(path, times, t + delta);
   for (let axis = 0; axis < 2; axis++) {
    const incoming = (at[axis] - before[axis]) / delta;
    const outgoing = (after[axis] - at[axis]) / delta;
    assert(Math.abs(incoming - outgoing) < .12);
   }
   assert(Math.abs(after[0] - before[0]) > delta);
  }
 }
});

test('lyric effects ease out before the next cue, while photo changes overlap', async () => {
 const { songs } = await import('../src/songs.js');
 const { lyricEffect } = await import('../src/lyricEffects.js');
 const { photoLayers, photoTimeline } = await import('../src/songFrames.js');
 const song = songs.find(s => s.id === 'csirac');
 for (const t of [4.5, 5.98, 6.56]) {
  for (const dt of [-.001, .001]) assert((lyricEffect(song, t + dt)?.weight ?? 0) < .001);
 }
 const frames = photoTimeline(songs.find(s => s.id === 'when-you-sleep'));
 const layers = photoLayers(frames, 140.45, .9);
 assert.equal(layers.length, 2);
 assert.notEqual(layers[0].frame.code, layers[1].frame.code);
 for (const layer of layers) assert(Math.abs(layer.opacity - .5) < .001);
 assert.deepEqual(photoLayers(frames, 140.45, .9), layers);
});

test('all four recordings drive continuous motion with no jump on an eighth note', async () => {
 const { danceAt, danceSky } = await import('../src/starDance.js');
 const { projectSky } = await import('../src/sky.js');
 const { songs } = await import('../src/songs.js');
 const { default: beats } = await import('../src/song-beats.json', { with: { type: 'json' } });
 const sky = projectSky(1080, 640);
 for (const {id, duration} of songs) {
  const { bpm, offset, levels } = beats[id];
  assert(Math.abs(levels.length / 2 * 30 / bpm + offset - duration) < .25);
  let high = 0;
  for (let n = 1; n < levels.length / 2; n++) {
   const t = offset + n * 30 / bpm;
   const left = danceAt(id, t - .00001);
   const right = danceAt(id, t + .00001);
   for (const key of Object.keys(left)) assert(Math.abs(left[key] - right[key]) < .001, id);
   const time = t + .28 * 30 / bpm;
   high = Math.max(high, danceAt(id,time).accent);
   const figures = danceSky(sky, id, time, 640 * .029);
   for (const figure of figures) {
    for (const [x,y] of figure.points) assert(x > 0 && x < 1080 && y > 0 && y < 640);
   }
  }
  assert(high > .2);
  assert.deepEqual(danceAt(id, 48), danceAt(id, 48));
 }
});

test('Infohazard moves more strongly when the bass comes in', async () => {
 const { danceAt } = await import('../src/starDance.js');
 const energy = start => Array.from({length: 300}, (_, i) => danceAt('infohazard', start + i / 30))
  .reduce((sum, a) => sum + Math.hypot(a.x, a.y), 0);
 assert(energy(120) > 2 * energy(10));
});
