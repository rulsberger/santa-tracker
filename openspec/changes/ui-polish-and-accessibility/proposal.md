## Why

A review of the 2D and 3D views, in schedule and live mode, on desktop and a 390px phone found accessibility gaps (a low-contrast focus ring, missing `lang`, small touch targets) and visual rough edges (an empty badge circle, map credits hidden under the footer trees, a phone map that opens cropped behind the search and sheet, snow invisible on the light basemap, a busy live route). The app is an unofficial community project made with the Fircrest Police Department's help; it should look cared for without implying it is an official product, and more UI changes are coming, so the shared rules go in specs first.

## What Changes

- **Badge slot**: the header avatar becomes a deliberate slot. It shows a neutral festive icon until the Fircrest PD approves use of its badge, then the supplied badge unaltered. No badge ships without written permission.
- **Attribution stays readable**: the footer trees and any other decoration never cover the map attribution.
- **Phone framing**: the initial and "Fircrest" home view fit the routes inside the area not covered by the search, chips and the bottom sheet.
- **Snow visible**: the 2D snow overlay stays visible on both light and dark basemaps. The header snow switch gets a clear label.
- **Live route**: the upcoming part of the route is a thin solid line instead of dashes, and the 2D sleigh marker is larger and clearer.
- **Pause Santa is a demo tool**: it appears only when the URL has `?pause`, not in the public panel.
- **Phone header**: in live mode the subtitle is hidden on narrow screens so the LIVE chip stays beside the title.
- **Accessibility**: a focus indicator that meets 3:1 contrast on every surface, a visible focus style on the sheet handle, `lang="en"` on the document, 44px touch targets on the compact chips (visual size unchanged), and a visible scrollbar thumb on the light panel.
- **Not changed**: the 2D map is already the specified default on every device. The 3D view seen in review came from a remembered choice in browser storage. No change is made there.

## Capabilities

### New Capabilities
- `app-accessibility`: focus indicator contrast, document language, touch target size, scrollable-region affordance.
- `app-shell`: header badge slot and its permission rule, attribution visibility, narrow-screen header in live mode.

### Modified Capabilities
- `scene-view`: initial and home framing respect the area covered by overlays.
- `scene-effects`: 2D snow overlay is visible on light basemaps; the snow switch is clearly labeled.
- `live-mode`: upcoming route and 2D sleigh styling; Pause Santa only with `?pause`.
- `animated-santa-3d`: its Pause Santa requirement now points at the same `?pause` availability.

## Impact

- Code: `index.html`, `src/main.css`, `src/components/{AppHeader,AppFooter,Festive,InfoSheet,NightSwitcher,ViewToggle,FindMyStreet,SnowOverlay,WeatherWidget,PauseToggle,App,TrackerMap,TrackerScene}`, and `TrackerMap/layers.ts`.
- Tests: unit tests for header, footer, snow overlay and the Pause gating; the e2e specs that reference header, footer and Pause.
- Docs: `README.md` and `.github/copilot-instructions.md` (Pause `?pause`, badge rule, accessibility conventions).
- No new dependencies. Wording changes (footer and title) are out of scope here and will follow once the PD answers.
