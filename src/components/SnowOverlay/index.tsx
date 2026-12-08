import { useEffect, useRef } from 'react';
import { observer } from 'mobx-react-lite';
import effects from '../../stores/effects';
import styles from './SnowOverlay.module.css';

const FLAKES = 120;

interface Flake {
  x: number;
  y: number;
  r: number;
  speed: number;
  drift: number;
  phase: number;
}

const makeFlake = (w: number, h: number, anywhere: boolean): Flake => ({
  x: Math.random() * w,
  y: anywhere ? Math.random() * h : -10,
  r: 1 + Math.random() * 2.5,
  speed: 0.4 + Math.random() * 1.1,
  drift: 0.3 + Math.random() * 0.7,
  phase: Math.random() * Math.PI * 2
});

/** Lightweight snowfall above the 2D map. It never takes pointer events and pauses while the tab is hidden. */
export const SnowOverlay = observer(() => {
  const active = effects.snowing;
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!active || !canvas || !ctx) return;

    let w = 0;
    let h = 0;
    let flakes: Flake[] = [];
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      flakes = Array.from({ length: FLAKES }, () => makeFlake(w, h, true));
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    let frame = 0;
    let t = 0;
    const tick = () => {
      t += 0.01;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      // A soft dark edge keeps the flakes visible on the pale basemap.
      ctx.strokeStyle = 'rgba(40, 70, 110, 0.55)';
      ctx.lineWidth = 1;
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.speed;
        f.x += Math.sin(t + f.phase) * f.drift;
        if (f.y > h + 5) flakes[i] = makeFlake(w, h, false);
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      frame = requestAnimationFrame(tick);
    };
    const onVisibility = () => {
      cancelAnimationFrame(frame);
      if (!document.hidden) frame = requestAnimationFrame(tick);
    };
    document.addEventListener('visibilitychange', onVisibility);
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', onVisibility);
      observer.disconnect();
    };
  }, [active]);

  return active ? <canvas ref={ref} className={styles.canvas} aria-hidden='true' data-testid='snow-overlay' /> : null;
});
