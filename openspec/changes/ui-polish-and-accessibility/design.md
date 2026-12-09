## Context

See `proposal.md` for the review findings. Relevant current state:

- Focus rings are per-component `outline: 3px solid #d99b26` (about 2.4:1 on white). The sheet handle has none. `main.css` holds global styles and Calcite variable overrides.
- `index.html` has no `lang`. The header avatar is a decorative `aria-hidden` circle with a Calcite star icon that renders blank.
- `sheetPadding()` in `TrackerMap/layers.ts` pads only the bottom (34% of the element) on phones and the right (392px) on wider screens. It ignores the search box and chips at the top and the footer trees, so the fit extent still hides routes. Both `TrackerMap` and `TrackerScene` call it.
- The footer trees (`Festive.module.css`, `.treesWrap`, `bottom: 100%`, `z-index: 30`) are drawn over the stage bottom and cover the SDK's attribution bar.
- `segmentSymbols.upcoming` is a 4px dashed gold line; the 2D sleigh is an 18px circle with a white outline.
- `SnowOverlay` draws `rgba(255,255,255,0.85)` flakes with no edge. `PauseToggle` renders whenever `state.liveMode` is true. The 2D/3D default is already 2D (see `scene-view`); 3D in the review came from `localStorage`.

## Goals / Non-Goals

**Goals:**
- One shared focus-ring token usable on light and dark surfaces.
- A single place that computes the uncovered area, used by both views.
- Changes land as small CSS or component edits with a unit test where behavior is added.

**Non-Goals:**
- Footer/title wording changes (waiting on the Fircrest PD).
- New 3D visuals, Santa model changes, or changing the 2D default.
- A full WCAG audit; this covers the findings listed in the proposal.

## Decisions

1. **Focus ring as a double ring token.** `main.css` defines `--focus-ring` (a 2px white inner ring plus a 3px evergreen `#14452f` outer ring, drawn with `outline` and `box-shadow`) and each component's `:focus-visible` uses it. Evergreen against white is about 10.9:1, and the white inner ring keeps it visible on the green header and footer. Alternative: swap gold for a darker gold; rejected because no single gold reaches 3:1 on both white and evergreen.
2. **Touch targets by pseudo-element.** The compact chip options get an `::after` that extends the hit area to 44px vertically without changing layout, and the gap between options is checked so hit areas do not overlap. Alternative: make the chips 44px tall; rejected because they sit over the map and would crowd the search box and the popup.
3. **Scrollbar.** Scope a darker thumb (`rgba(20, 69, 47, 0.45)`) to the panel's `.content`, leaving the global scrollbar alone. Alternative: change the global thumb; rejected because the white thumb is intended for dark surfaces.
4. **Attribution above the trees.** Rather than shrinking the trees, give the map views a bottom UI inset equal to the tree height (`--tree-height`, 96px desktop, 52px phone) via the SDK's `view.padding`/`ui` margins, so attribution sits above the trees. The tree wrap stays `pointer-events: none`. Alternative: hide the trees on the map edge; rejected because the trees are the main festive element. Verify in the browser at both sizes and in 2D and 3D, since 3D uses a different attribution component.
5. **Framing.** Replace `sheetPadding(elementHeight)` with an `overlayPadding(el)` that returns top, bottom, left and right padding from measured elements where possible (search box and chips height at the top, `[data-testid=info-sheet]` height on phones, the 392px card on wider screens, plus the tree inset). Both views call it on ready and when the sheet snaps. Measuring avoids magic percentages that drift when the layout changes. Alternative: keep percentages and tune them; rejected because the sheet height is already 34%, 72% or a 40px tab.
6. **Badge slot.** `AppHeader` renders an `<img>` when `import.meta.env.VITE_BADGE_URL` is set (alt text "Fircrest Police Department badge") and an inline neutral SVG star otherwise. No asset is committed. It is not part of the garland and has no filter or animation. Alternative: a config field in `src/config.*`; rejected because config.test must not change and this is a deploy-time choice.
7. **Live route styling.** `upcoming` becomes a solid 2px line in a pale gold with 0.7 alpha; current and visited keep their widths. The 2D sleigh becomes a 28px berry circle with a 3px white outline and a gold ring (a layered symbol), still one graphic. The 3D cone and Santa are untouched.
8. **Snow flakes.** Draw each flake with a 1px translucent dark-blue stroke (`rgba(40, 70, 110, 0.5)`) around the white fill. This is cheap on a 2D canvas and works on both basemaps. The header snow control keeps the Calcite switch, adds a `calcite-icon` snowflake, and sets a descriptive accessible name ("Falling snow").
9. **Pause behind `debug`.** A small helper reads `new URLSearchParams(location.search).has('debug')` once, like `isDemoLive`, and `App` renders `PauseToggle` only when it is true. The store logic is unchanged. Unit tests cover the helper and the gating.
10. **Compact live header.** CSS only: at 600px and below, `.titleRow` stays `nowrap` and the subtitle is hidden via a `data-live` attribute on the header. Schedule mode keeps the subtitle.

## Risks / Trade-offs

- [SDK attribution position differs between 2D and 3D] → verify with screenshots in both views at 1280px and 390px, with the sheet at each snap.
- [Measured padding runs before layout settles] → recompute on `resize`, sheet snap, and view ready; keep the fallback to the old numbers if an element is missing.
- [Larger hit areas overlap on narrow screens] → add a unit or e2e check on the bounding boxes of adjacent options.
- [Hiding Pause removes a handy demo tool] → still available with `?pause`; documented in the README.
- [Ring token changes every control's look] → reviewed by screenshots; only the outline color and the double ring change.
