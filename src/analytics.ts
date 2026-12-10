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
