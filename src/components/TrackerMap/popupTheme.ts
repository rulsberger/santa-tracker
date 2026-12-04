import { BERRY, EVERGREEN, GOLD } from './layers';

const TILE_W = 168;
const TILE_H = 26;
const WIRE = '#0e3322';

/** White glass vanishes on the cream body, so white bulbs get a wider, warm-gold layered halo; others a soft one. */
const halo = (cx: number, color: string) =>
  color === WHITE
    ? `<circle cx="${cx}" cy="15" r="12" fill="#ffd45e" opacity=".22"/>` +
      `<circle cx="${cx}" cy="15" r="9.500" fill="#ffd45e" opacity=".4"/>` +
      `<circle cx="${cx}" cy="15" r="6.500" fill="#fff3b0" opacity=".8"/>`
    : `<circle cx="${cx}" cy="15" r="9" fill="${color}" opacity=".3"/>`;

/** A C9-style bulb: socket cap, teardrop glass, soft glow and a glossy highlight, hanging from the wire at cx. */
const bulbSvg = (cx: number, color: string, lit: number) =>
  `<g opacity="${lit}">${halo(cx, color)}` +
  `<rect x="${cx - 3}" y="4" width="6" height="5" rx="1" fill="#2b2b2b"/>` +
  `<path d="M${cx - 3} 8h6c4 4 3.5 12-3 13.500-6.500-1.500-7-9.500-3-13.500z" fill="${color}" stroke="#00000066" stroke-width=".6"/>` +
  `<ellipse cx="${cx - 1.8}" cy="13.500" rx="1.200" ry="2.600" fill="#fff" opacity=".65"/></g>`;

/** One string of lights as a repeating tile. Two offset sets (A and B) alternate to twinkle. */
const lightsTile = (bulbs: [number, string, number][]) => {
  const wire = `<path d="M0 3${Array.from({ length: TILE_W / 28 }, (_, i) => `Q${i * 28 + 14} 8 ${i * 28 + 28} 3`).join('')}" fill="none" stroke="${WIRE}" stroke-width="2.2"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE_W}" height="${TILE_H}" viewBox="0 0 ${TILE_W} ${TILE_H}">${wire}${bulbs.map(([x, c, lit]) => bulbSvg(x, c, lit)).join('')}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};

const RED = '#ff3b4a';
const GOLD_BULB = '#ffc233';
const WHITE = '#fffdf5';
const COLORS = [RED, GOLD_BULB, WHITE];

/** Two frames of the string, matching the garland's red, gold and white: even bulbs lit, then odd bulbs. */
const frame = (litParity: 0 | 1) =>
  lightsTile(
    Array.from({ length: TILE_W / 28 }, (_, i): [number, string, number] => [
      14 + i * 28,
      COLORS[i % COLORS.length],
      i % 2 === litParity ? 1 : 0.35
    ])
  );
const FRAME_ONE = frame(0);
const FRAME_TWO = frame(1);
const css = `
.esri-popup__main-container {
  --calcite-panel-background-color: #fffaf0;
  --calcite-panel-header-background-color: #9b1b24;
  --calcite-panel-heading-text-color: #ffffff;
  --calcite-panel-header-action-text-color: #ffffff;
  --calcite-panel-header-action-text-color-press: ${GOLD};
  --calcite-panel-header-action-background-color: transparent;
  --calcite-panel-header-action-background-color-hover: rgba(255, 255, 255, 0.18);
  --calcite-panel-header-border-block-end: 3px solid ${GOLD};
  --calcite-flow-item-header-border-block-end: 3px solid ${GOLD};
  --calcite-flow-background-color: #fffaf0;
  --calcite-flow-header-background-color: #9b1b24;
  --calcite-flow-heading-text-color: #ffffff;
  --calcite-flow-header-action-text-color: #ffffff;
  --calcite-flow-header-action-text-color-press: ${GOLD};
  --calcite-flow-header-action-background-color: transparent;
  --calcite-flow-header-action-background-color-hover: rgba(255, 255, 255, 0.18);
  --calcite-flow-corner-radius: 14px;
  border-radius: 14px;
  box-shadow: 0 6px 22px rgba(20, 69, 47, 0.35);
}

/* The light string is the line between the header and the body, with bulbs hanging over the body. */
.esri-popup__main-container .esri-features__content-container::before {
  content: '';
  display: block;
  height: ${TILE_H}px;
  margin: -12px -12px 4px;
  pointer-events: none;
  background-image: ${FRAME_ONE};
  background-repeat: repeat-x;
  background-position: 0 -2px;
  background-size: ${TILE_W}px ${TILE_H}px;
  animation: santa-popup-twinkle 1.6s steps(1, end) infinite;
}

@keyframes santa-popup-twinkle {
  50% { background-image: ${FRAME_TWO}; }
}

@media (prefers-reduced-motion: reduce) {
  .esri-popup__main-container .esri-features__content-container::before { animation: none; }
}

/* The footer trees cover the map's attribution bar, so the footer shows the data attribution instead. */
.esri-view-attribution {
  display: none;
}

/* The built-in "Zoom to" bar is not needed for a single address pin. */
.esri-popup__main-container calcite-action-bar[slot='action-bar'] {
  display: none;
}
.esri-popup__main-container .esri-features__heading {
  margin: 0;
  color: #ffffff;
  font-family: 'Lora', Georgia, serif;
  font-size: 1.1rem;
  font-weight: 600;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
}

.esri-popup__main-container calcite-action[slot='header-actions-end'] {
  --calcite-action-text-color: #ffffff;
  --calcite-action-text-color-hover: ${GOLD};
  --calcite-action-background-color: transparent;
  --calcite-action-background-color-hover: rgba(255, 255, 255, 0.18);
}

.santa-popup p {
  margin: 0 0 8px;
  color: #3b3b3b;
  font-size: 0.95rem;
  line-height: 1.4;
}

.santa-popup p:last-child { margin-bottom: 0; }

.santa-popup .santa-popup__date {
  padding: 8px 10px;
  border-left: 4px solid ${BERRY};
  border-radius: 6px;
  background: #fdecec;
  color: ${EVERGREEN};
  font-weight: 600;
}

.santa-popup .santa-popup__date::before {
  content: '\\1F385\\00a0';
}
`;

let sheet: CSSStyleSheet | undefined;

/** Adopts the festive popup theme into the view element's shadow root, where the SDK renders its popup. */
export const installPopupTheme = (host: HTMLElement) => {
  const root = host.shadowRoot;
  if (!root || typeof CSSStyleSheet === 'undefined' || !('adoptedStyleSheets' in root)) return;
  sheet ??= new CSSStyleSheet();
  if (!sheet.cssRules.length) sheet.replaceSync(css);
  if (!root.adoptedStyleSheets.includes(sheet)) root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
};
