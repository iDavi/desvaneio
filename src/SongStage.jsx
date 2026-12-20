import CatFollower from './CatFollower';
import StarField from './StarField';
import { instrumentalPhoto } from './songFrames';
import { lyricStar } from './starDance';

export default function SongStage({ song, time, lyrics, view, reducedMotion }) {
  const height = view.bottom - view.top;
  const marker = lyrics && !reducedMotion && lyricStar(song.id, lyrics, time);
  const frame = !lyrics && view.cats && !reducedMotion && instrumentalPhoto(song, time);
  const photo = frame && <div className="song-photo" style={{ '--exposure': frame.opacity }}>
    <img alt="" src={`https://http.cat/${frame.code}.jpg`} />
  </div>;

  return <>
    <div className={`song-words ${song.id}`} aria-hidden="true"
      style={{ top: view.top, height, '--visible-height': height + 'px' }}>
      <StarField />
      {song.id === 'infohazard' && !reducedMotion ? <CatFollower>{photo}</CatFollower> : photo}
      {lyrics?.words.map((word, i) => <span key={`${lyrics.index}-${i}`} className="song-word"
        style={{ visibility: i <= lyrics.active ? 'visible' : 'hidden' }}>
        {word.text}
        {marker && i === lyrics.active && <svg className="lyric-star" viewBox="0 0 20 20"
          style={{ left: marker.progress * 100 + '%', marginTop: marker.bounce }}>
          <path d="M10 0 12.7 6.6 20 7.4 14.5 12 16.2 19.2 10 15.4 3.8 19.2 5.5 12 0 7.4 7.3 6.6Z" />
        </svg>}
      </span>)}
    </div>
    <p className="sr-only">{lyrics?.words.slice(0, lyrics.active + 1).map(word => word.text).join(' ')}</p>
  </>;
}
