import { useLayoutEffect, useRef } from 'react';

// The same element stays mounted across photo cuts. Move it independently
// of the media clock so pointer tracking also works while the song is paused.
export default function CatFollower({ children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const node = ref.current;
    const stage = node.parentElement;
    const room = stage.closest('.song-room');
    let x = 0, y = 0, targetX = 0, targetY = 0;
    let frame = 0, previous = 0;
    function advance(now) {
      const dt = Math.min(64, Math.max(0, now - previous));
      previous = now;
      const blend = 1 - Math.exp(-dt / 85);
      x += (targetX - x) * blend;
      y += (targetY - y) * blend;
      const settled = Math.hypot(targetX - x, targetY - y) < .4;
      if (settled) { x = targetX; y = targetY; }
      const tilt = Math.max(-5, Math.min(5, (targetX - x) * .025));
      node.style.transform = `translate3d(${x}px,${y}px,0) rotate(${tilt}deg)`;
      frame = settled ? 0 : requestAnimationFrame(advance);
    }
    function follow(event) {
      if (event.target.closest('.song-controls')) return;
      const rect = stage.getBoundingClientRect();
      const localY = event.clientY - rect.top;
      if (localY < 0 || localY > rect.height) return;
      const limitX = Math.max(0, (rect.width - node.offsetWidth) / 2 - 12);
      const limitY = Math.max(0, (rect.height - node.offsetHeight) / 2 - 12);
      targetX = Math.max(-limitX, Math.min(limitX, event.clientX - rect.left - rect.width / 2));
      targetY = Math.max(-limitY, Math.min(limitY, localY - rect.height / 2));
      if (!frame) {
        previous = performance.now();
        frame = requestAnimationFrame(advance);
      }
    }
    function reset() {
      cancelAnimationFrame(frame);
      frame = x = y = targetX = targetY = 0;
      node.style.transform = '';
    }
    const observer = new ResizeObserver(reset);
    observer.observe(stage);
    room.addEventListener('pointermove', follow);
    room.addEventListener('pointerdown', follow);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      room.removeEventListener('pointermove', follow);
      room.removeEventListener('pointerdown', follow);
    };
  }, []);
  return <div className="cat-follower" ref={ref}>{children}</div>;
}
