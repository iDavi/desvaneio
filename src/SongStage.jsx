import { lyricEffect } from './lyricEffects';
import StarField from './StarField';
import { photoFrame } from './songFrames';

function Photo({ frame }) {
  return Array.from({ length: frame.copies ?? 1 }, (_, i) => (
    <div key={i} className="song-photo" style={{
      '--x': frame.x - i * 13 + '%', '--y': frame.y - i * 7 + '%',
      '--size': frame.width + 'vmin', '--shift': (frame.shift ?? 0) + 'px',
    }}>
      <img alt="" src={`https://http.cat/${frame.code}.jpg`} style={{ scale: frame.zoom ?? 1 }} />
    </div>
  ));
}

export default function SongStage({ song, time, lyrics, view, reducedMotion }) {
  const { index, words = [], row } = lyrics ?? {};
  const active = words.filter(word => word.visible);
  const last = active.at(-1);
  const gap = !last;
  const cue = reducedMotion ? null : lyricEffect(song, time);
  const frame = view.cats && !reducedMotion && photoFrame(song.id, time, gap, index, cue);
  const drift = cue?.name === 'away' ? cue.progress ** 2 : 0;
  const fall = cue?.name === 'down' ? cue.progress ** 2 : 0;
  const effect = reducedMotion ? '' : song.id;
  const height = view.bottom - view.top;
  const accent = effect === 'csirac' && last && index % 4 !== 1 &&
    last.start === song.lyrics[index].words.at(-1).start;
  const chase = effect === 'infohazard' && last && (index < 8 || index % 3 === 2);
  const repeat = effect === 'somebody-pay-nina';
  const line = row;

  return <>
    <div className={`song-words ${effect} ${line ? 'is-row' : ''}`} aria-hidden="true"
      style={{ top: view.top, height, '--visible-height': height + 'px' }}>
      <StarField song={song.id} time={reducedMotion ? 0 : time} cue={cue} />
      {frame && <Photo frame={frame} />}
      {accent ? <span className={index % 4 === 0 ? 'pinpoint' : 'shout'}
        style={{ '--letters': last.text.length }}>{last.text}</span>
        : chase ? <span className="chase">{last.text}</span>
        : repeat ? <div className="staircase" style={{ '--step': index % 5 }}>
          {words.map((word, i) => <span key={word.id} className="song-word"
            style={{ visibility: word.visible ? 'visible' : 'hidden', marginTop: (i % 4) * .48 + 'em' }}>{word.text}</span>)}
        </div>
        : words.map(word => <span key={word.id} className="song-word"
          style={line ? { visibility: word.visible ? 'visible' : 'hidden',
              translate: `${drift * 65}vw ${fall * 35}vh`, opacity: 1 - drift }
            : { left: word.position.x + '%', top: word.position.y + '%' }}>
          {word.text}
        </span>)}
    </div>
    <p className="sr-only">{active.map(word => word.text).join(' ')}</p>
  </>;
}
