import { BERRY, EVERGREEN, GOLD } from './layers';

const TILE_W = 112;
const TILE_H = 26;
const WIRE = '#0e3322';

/** A C9-style bulb: socket cap, teardrop glass, soft glow and a glossy highlight, hanging from the wire at cx. */
const bulbSvg = (cx: number, color: string) =>
  `<circle cx="${cx}" cy="15" r="9" fill="${color}" opacity=".3"/>` +
  `<rect x="${cx - 3}" y="4" width="6" height="5" rx="1" fill="#2b2b2b"/>` +
  `<path d="M${cx - 3} 8h6c4 4 3.5 12-3 13.500-6.500-1.500-7-9.500-3-13.500z" fill="${color}" stroke="#00000040" stroke-width=".6"/>` +
  `<ellipse cx="${cx - 1.8}" cy="13.500" rx="1.200" ry="2.600" fill="#fff" opacity=".65"/>`;

/** One string of lights as a repeating tile. Two offset sets (A and B) alternate to twinkle. */
const lightsTile = (bulbs: [number, string][]) => {
  const wire = `<path d="M0 3Q14 8 28 3Q42 8 56 3Q70 8 84 3Q98 8 112 3" fill="none" stroke="${WIRE}" stroke-width="1.400"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE_W}" height="${TILE_H}" viewBox="0 0 ${TILE_W} ${TILE_H}">${wire}${bulbs.map(([x, c]) => bulbSvg(x, c)).join('')}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};

const SET_A = lightsTile([
  [14, '#ff3b4a'],
  [70, '#2fd16f']
]);
const SET_B = lightsTile([
  [42, '#ffc233'],
  [98, '#3fa4ff']
]);
const css = `
.esri-popup__main-container {
  --calcite-panel-background-color: #fffaf0;
  --calcite-panel-header-background-color: #9b1b24;
  --calcite-panel-header-top-space: 26px;
  --calcite-panel-heading-text-color: #ffffff;
  --calcite-panel-header-action-text-color: #ffffff;
  --calcite-panel-header-action-text-color-press: ${GOLD};
  --calcite-panel-header-action-background-color: transparent;
  --calcite-panel-header-action-background-color-hover: rgba(255, 255, 255, 0.18);
  --calcite-panel-header-border-block-end: 3px solid ${GOLD};
  --calcite-flow-item-header-border-block-end: 3px solid ${GOLD};
  --calcite-flow-background-color: #fffaf0;
  --calcite-flow-header-background-color: #9b1b24;
  --calcite-flow-header-top-space: 26px;
  --calcite-flow-heading-text-color: #ffffff;
  --calcite-flow-header-action-text-color: #ffffff;
  --calcite-flow-header-action-text-color-press: ${GOLD};
  --calcite-flow-header-action-background-color: transparent;
  --calcite-flow-header-action-background-color-hover: rgba(255, 255, 255, 0.18);
  --calcite-flow-corner-radius: 14px;
  position: relative;
  border-radius: 14px;
  box-shadow: 0 6px 22px rgba(20, 69, 47, 0.35);
}

.esri-popup__main-container::before,
.esri-popup__main-container::after {
  content: '';
  position: absolute;
  z-index: 2;
  top: -9px;
  left: 6px;
  right: 6px;
  height: ${TILE_H}px;
  pointer-events: none;
  background-repeat: repeat-x;
  background-size: ${TILE_W}px ${TILE_H}px;
  animation: santa-popup-twinkle 1.6s ease-in-out infinite alternate;
}

.esri-popup__main-container::before { background-image: ${SET_A}; }

.esri-popup__main-container::after {
  background-image: ${SET_B};
  animation-delay: -0.8s;
}

@keyframes santa-popup-twinkle {
  from { opacity: 0.45; }
  to { opacity: 1; }
}

@media (prefers-reduced-motion: reduce) {
  .esri-popup__main-container::before,
  .esri-popup__main-container::after { animation: none; opacity: 1; }
}
.esri-popup__main-container .esri-features__heading {
  margin: 0;
  transform: translateY(6px);
  color: #ffffff;
  font-family: 'Lora', Georgia, serif;
  font-size: 1.1rem;
  font-weight: 600;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
}

.esri-popup__main-container calcite-action[slot='header-actions-end'] {
  transform: translateY(6px);
  --calcite-action-text-color: #ffffff;
  --calcite-action-text-color-hover: ${GOLD};
  --calcite-action-background-color: transparent;
  --calcite-action-background-color-hover: rgba(255, 255, 255, 0.18);
}

.esri-popup__main-container calcite-action-bar[slot='action-bar'] {
  border-top: 3px solid ${GOLD};
  --calcite-action-background-color: #fffaf0;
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
