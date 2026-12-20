import { useEffect, useRef, useState } from 'react';
import { chooseSong, songs } from './songs.js';
import { visibleLyrics } from './songTimeline';
import PlayPrompt from './PlayPrompt';
import SongStage from './SongStage';
import { photos } from './songFrames';

const requested = new URLSearchParams(location.search).get('song');
const preview = songs.find(song => song.id === requested);

export default function SongRoom() {
  const [song] = useState(() => preview ?? chooseSong(songs));
  const startTime = song.startTime ?? 0;
  const room = useRef(null);
  const audio = useRef(null);
  const playButton = useRef(null);
  const userPaused = useRef(false);
  const [view, setView] = useState({ bar: false, cats: false, top: 0, bottom: 0 });
  const [playing, setPlaying] = useState(false);
  const [hasPlayed, setHasPlayed] = useState(false);
  const [time, setTime] = useState(startTime);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReducedMotion(preference.matches);
    preference.addEventListener('change', change);
    return () => preference.removeEventListener('change', change);
  }, []);

  useEffect(() => {
    const check = () => {
      const element = room.current;
      const box = element.getBoundingClientRect();
      const height = window.innerHeight;
      const visible = Math.max(0, Math.min(box.bottom, height) - Math.max(box.top, 0));
      const barHeight = parseFloat(getComputedStyle(element).getPropertyValue('--song-bar-height'));
      setView({
        bar: visible >= box.height * .2,
        cats: visible >= box.height * .5,
        top: Math.max(0, box.top),
        bottom: Math.max(0, Math.min(box.bottom, height - barHeight)),
      });
    };
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    const observer = new ResizeObserver(check);
    observer.observe(document.body);
    check();
    return () => {
      window.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const media = audio.current;
    const update = (event) => {
      if (event?.target?.closest?.('.song-controls')) return;
      if (!view.bar || document.hidden) { media.pause(); return; }
      if (media.paused && !userPaused.current && !media.ended) {
        media.play().catch(() => { if (media.paused) setPlaying(false); });
      }
    };
    update();
    document.addEventListener('visibilitychange', update);
    document.addEventListener('pointerdown', update);
    document.addEventListener('keydown', update);
    return () => {
      document.removeEventListener('visibilitychange', update);
      document.removeEventListener('pointerdown', update);
      document.removeEventListener('keydown', update);
      media.pause();
    };
  }, [view.bar]);

  useEffect(() => {
    if (!playing) return;
    let frame;
    const tick = () => { setTime(audio.current.currentTime); frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  async function toggle() {
    const media = audio.current;
    if (!media.paused) { userPaused.current = true; media.pause(); return; }
    userPaused.current = false;
    if (media.ended) media.currentTime = startTime;
    try { await media.play(); setError(false); } catch { setError(true); }
  }

  const keepLine = reducedMotion || song.id === 'when-you-sleep' || song.id === 'somebody-pay-nina';
  const lyrics = visibleLyrics(song.lyrics, time, keepLine);
  const showWords = view.bar && view.bottom > view.top;
  useEffect(() => {
    if (preview) room.current.scrollIntoView({ block: 'start' });
  }, []);

  useEffect(() => {
    if (!view.bar || reducedMotion) return;
    for (const code of photos[song.id]) {
      const image = new Image();
      image.src = `https://http.cat/${code}.jpg`;
    }
  }, [song, view.bar, reducedMotion]);

  function aim(event) {
    if (song.id !== 'infohazard' || reducedMotion) return;
    const style = room.current.style;
    style.setProperty('--aim-x', event.clientX + 'px');
    style.setProperty('--aim-y', event.clientY - view.top + 'px');
  }

  return (
    <section ref={room} onPointerMove={aim} onPointerDown={aim} className="song-room" aria-label={`${song.title} — ${song.artist}`}>
      <audio ref={audio} preload="none" src={`${import.meta.env.BASE_URL}audio/${song.id}.m4a`}
        onPlay={() => { setPlaying(true); setHasPlayed(true); }} onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); setTime(audio.current.currentTime); }}
        onLoadedMetadata={() => {
          audio.current.currentTime = startTime;
          setTime(startTime);
          setDuration(audio.current.duration);
        }}
        onSeeked={() => setTime(audio.current.currentTime)} onError={() => setError(true)} />
      {showWords && <SongStage song={song} time={time} lyrics={lyrics} view={view} reducedMotion={reducedMotion} />}
      {view.bar && <div className="song-controls">
        <div className={`song-controls-inner${hasPlayed ? '' : ' is-awaiting-playback'}`}>
          <span className="song-art" aria-hidden="true" style={{ backgroundImage: `url("${import.meta.env.BASE_URL}images/${song.id}-cover.jpg")` }} />
          <span className="song-credit"><strong>{song.title}</strong><span>{song.artist}</span></span>
          <button ref={playButton} type="button" onClick={toggle} aria-label={`${playing ? 'Pausar' : 'Tocar'} ${song.title}`}>
            {playing ? 'Ⅱ' : '▶'}
          </button>
          <span className="song-progress" style={{ '--song-progress': `${Math.min(100, time / (duration || song.duration) * 100)}%` }}>
            <input type="range" min="0" max={duration || song.duration} step="0.1" value={time}
              aria-label="Posição da música" onChange={event => {
                const value = Number(event.target.value); audio.current.currentTime = value; setTime(value);
              }} />
          </span>
        </div>
        {error && <span className="song-error" role="status">Toque para tentar novamente.</span>}
      </div>}
      {view.bar && !playing && <PlayPrompt buttonRef={playButton} zoneTop={view.top} zoneBottom={view.bottom} reducedMotion={reducedMotion} />}
    </section>
  );
}
