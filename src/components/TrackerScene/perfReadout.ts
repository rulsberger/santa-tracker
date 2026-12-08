/** True when the dev-only `?perf` readout was asked for. Never true in production builds. */
export const perfRequested = () => import.meta.env.DEV && new URLSearchParams(window.location.search).has('perf');

/** Small fps and `view.performanceInfo` overlay for measuring scene changes. Returns a function that removes it. */
export const startPerfReadout = (view: __esri.SceneView): (() => void) => {
  const box = document.createElement('div');
  box.setAttribute('data-testid', 'perf-readout');
  Object.assign(box.style, {
    position: 'fixed',
    left: '8px',
    bottom: '8px',
    zIndex: '1000',
    padding: '4px 8px',
    font: '12px monospace',
    color: '#fff',
    background: 'rgba(0,0,0,0.7)',
    pointerEvents: 'none',
    whiteSpace: 'pre'
  });
  document.body.appendChild(box);

  let frames = 0;
  let last = performance.now();
  let raf = requestAnimationFrame(function tick() {
    frames += 1;
    const now = performance.now();
    if (now - last >= 1000) {
      const info = view.performanceInfo;
      const mb = (bytes: number) => Math.round(bytes / 1048576);
      box.textContent =
        `${Math.round((frames * 1000) / (now - last))} fps  quality ${info.quality.toFixed(2)}\n` +
        `memory ${mb(info.usedMemory)} / ${mb(info.totalMemory)} MB`;
      frames = 0;
      last = now;
    }
    raf = requestAnimationFrame(tick);
  });

  return () => {
    cancelAnimationFrame(raf);
    box.remove();
  };
};
