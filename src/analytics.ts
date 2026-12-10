/** Cookie-free visit counting with GoatCounter. Off unless VITE_GOATCOUNTER_CODE is set in a production build. */
interface GoatCounter {
  count: (vars: { path: string; title?: string; event?: boolean }) => void;
}

declare global {
  interface Window {
    goatcounter?: GoatCounter;
  }
}

export const startAnalytics = () => {
  const code = import.meta.env.VITE_GOATCOUNTER_CODE;
  if (!code || !import.meta.env.PROD || navigator.doNotTrack === '1') return;
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://gc.zgo.at/count.js';
  script.dataset.goatcounter = `https://${code}.goatcounter.com/count`;
  document.head.appendChild(script);
};

/** Counts a named action. Never pass anything a visitor typed, such as an address. */
export const trackEvent = (name: string) => {
  if (!import.meta.env.PROD || navigator.doNotTrack === '1') return;
  window.goatcounter?.count({ path: `event/${name}`, title: name, event: true });
};

/** Counts how many visits stay open for 1, 5, 15 and 30 minutes of visible time. No visitor ID is kept. */
export const startDwellEvents = () => {
  const marks = [1, 5, 15, 30];
  let seconds = 0;
  const timer = window.setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    seconds += 5;
    const minutes = seconds / 60;
    if (marks.includes(minutes)) trackEvent(`stayed-${minutes}min`);
    if (minutes >= marks[marks.length - 1]) window.clearInterval(timer);
  }, 5000);
  return () => window.clearInterval(timer);
};
