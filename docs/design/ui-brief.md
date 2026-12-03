# UI design brief (from the Stitch mockup)

Source: `docs/design/stitch-reference/code.html` (static Tailwind mockup, reference only; not shipped). We keep its look and feel and rebuild it with Calcite Design System and Esri map components. No Tailwind, no CSS 3D tilt, no hotlinked fonts or images.

## 1. What we take

| Mockup | Keep as |
|---|---|
| Deep evergreen header with gold ring avatar, title, LIVE pill | `calcite-shell` header slot with brand colours; status chip driven by tracker state |
| Split layout: map left (8/12), panel right (4/12) | Desktop: map + `calcite-shell-panel` (end). Mobile: full-bleed map + bottom sheet |
| Pill search "Enter your Fircrest street" | Address search (Esri geocoder suggest, Fircrest extent) |
| Legend: Traveled, Upcoming, Your Street | Map legend card (Calcite) |
| "Follow Santa" / recenter | Button that keeps the map centred on the sleigh |
| Result card for a street | Address status card: Not yet / Near / Passed / No pass |
| "Sleigh Watch" card (current street, next landmark, friendly note) | Status card; note text from tracker state; street/landmark names only if the route data carries them |
| Route timeline list | Optional later: landmarks along the route (needs ordered landmark data); not v1 |
| Snow canvas | Light snow overlay, off for `prefers-reduced-motion` and on low-power |
| Garland and trees (SVG) | Original decorative SVGs, kept out of the map and the controls |
| Footer "Powered by Esri" | Footer credit and disclaimer text |

## 2. Theme tokens

Mapped onto Calcite CSS variables (set on `:root` / `calcite-mode-*` classes; check contrast with Calcite's own tokens).

| Role | Mockup value | Calcite use |
|---|---|---|
| Brand / header | `#14452F` evergreen | `--calcite-color-brand`, shell header |
| Brand container | `#1D5C3F` / `#2D6A4F` | hover, selected |
| Accent berry (traveled, LIVE) | `#9B1B24` / `#C92A35` | accent, route "traveled" symbol |
| Gold | `#D99B26` | highlights, avatar ring, focus ring |
| Secondary amber | `#8F4F14` | "Your street" marker |
| Surface | `#F8FAF9` (+ container tints), `#E6EEF5` snow-sky | surface and background |
| Fonts | Lora (headings), DM Sans (body), JetBrains Mono (clock) | self-hosted with `@fontsource` packages, no Google Fonts requests |
| Icons | Material Symbols | Calcite icons |
| Radii | 8 / 12 / 16 / 24 px, full pills | Calcite shape tokens plus pill chips |

Note: this palette differs from the earlier navy/red/gold flyer palette in SPEC §6.4. The mockup's evergreen wins for UI chrome. Navy stays optional for headings.

## 3. Component mapping

- Shell: `calcite-shell`, `calcite-shell-panel`, `calcite-panel`.
- Cards and lists: `calcite-card`, `calcite-list`, `calcite-list-item`, `calcite-notice`, `calcite-chip`, `calcite-button`, `calcite-input`.
- Map: `arcgis-map` (2D) with GraphicsLayers for traveled route, upcoming route, sleigh and the address pin; route layer loaded once.
- Search: `arcgis-search` configured for the Esri geocoder with the Fircrest extent, or `calcite-combobox` over the suggest endpoint if we need tighter control.
- Locate: `arcgis-locate` (only on tap).
- Zone chips: night switcher (North / Wednesday, South / Thursday) using `calcite-segmented-control`.

## 4. Where the mockup conflicts with the spec

| Mockup feature | Issue | Decision proposed |
|---|---|---|
| "Wave to Santa (148)" counter | A public counter needs anonymous writes, which we ruled out | Drop. Optional local-only "wave" animation with no count |
| Weather pill "34F Light Snow" | Needs an external weather API and is fake today | Drop, or keep as pure decoration with no data claim. Prefer drop |
| West / East Fircrest zones | The real event is two nights: North End (Wed) and South End (Thu) | Replace zone chips with the night switcher |
| Fixed stop timeline with "~10 min" | Stops are arbitrary addresses; ETAs are phase 2 | v1 shows distance based wording; timeline only if PD supplies landmarks |
| "Murphy the Bear" mascot, Fircrest/PD wording, "Starts at 5:30 PM" | City mascot/logo and PD name need approval | Use placeholders until approved. Do not hotlink the Google image URLs |
| CSS 3D tilt of the map | Fake; hurts mobile performance and touch | Drop. Real tilt would need `arcgis-scene`; not v1 |
| Google Fonts, Material Symbols, Tailwind CDN | Third-party requests on cell data, privacy | Self-host fonts, use Calcite icons, no Tailwind |
| Hard-coded street list and sample data | Mock only | Replaced by geocoded addresses and tracker state |

## 5. Mobile-first layout

- Phones: map fills the screen; bottom sheet (peek / half / full) holds status, search and result. Header collapses to title + status chip. Garland and trees hidden below 480 px.
- Tablets and desktop: the mockup's 8/4 split.
- Touch targets 44 px, `aria-live=polite` for status changes, visible focus rings in gold.
