## 1. Accessibility baseline

- [x] 1.1 Add `lang="en"` to `index.html`
- [x] 1.2 Add the `--focus-ring` token to `src/main.css` and use it in the `:focus-visible` styles of NightSwitcher, ViewToggle, FindMyStreet and the InfoSheet handle
- [x] 1.3 Extend the compact night and view chip hit areas to 44px without changing their look or overlapping
- [x] 1.4 Give the panel `.content` a visible scrollbar thumb (3:1 against the panel)

## 2. Header and footer

- [x] 2.1 Replace the blank avatar with the badge slot: waving Santa image (`public/images/santa-avatar.png`), or `VITE_BADGE_URL` image with alt text when set
- [x] 2.2 Hide the header subtitle on 600px and narrower screens in live mode and keep the LIVE chip beside the title
- [x] 2.3 Keep the map attribution clear of the footer trees in 2D and 3D, desktop and phone
- [x] 2.4 Update `Festive.test.tsx` and the header/footer e2e spec for these changes

## 3. Framing

- [x] 3.1 Replace `sheetPadding` with an `overlayPadding` that accounts for the search box, chips, trees and the sheet
- [x] 3.2 Use it in `TrackerMap` and `TrackerScene` on ready, resize, sheet snap and "Fircrest" home
- [x] 3.3 Verify at 390x844 and 1280x800 that both routes and both date labels are fully visible

## 4. Snow

- [x] 4.1 Give the 2D snow flakes a soft dark edge so they show on the light basemap
- [x] 4.2 Add a snowflake icon and descriptive accessible name to the header snow switch
- [x] 4.3 Extend the SnowOverlay and WeatherWidget unit tests

## 5. Live mode

- [x] 5.1 Make the upcoming route a thin solid line (`segmentSymbols.upcoming`) and update `RouteGraphics.test.ts`
- [x] 5.2 Enlarge and strengthen the 2D sleigh marker
- [x] 5.3 Show the Pause Santa switch only with `?pause`, with a unit test for the gating

## 6. Verify and document

- [x] 6.1 Run `npm run lint`, `npm run typecheck`, `npm run test:run` and `npm run test:e2e`
- [x] 6.2 Take screenshots (schedule and live, desktop and phone) and compare with the review
- [x] 6.3 Update `README.md` and `.github/copilot-instructions.md` (Pause with `?pause`, badge rule and `VITE_BADGE_URL`, focus-ring token, attribution inset)
