## 1. Effects state

- [ ] 1.1 Add an `effects` MobX store (snow override, weather effect, lighting time) with actions and tests
- [ ] 1.2 Start snow automatically when live mode starts; honor prefers-reduced-motion

## 2. Fircrest weather

- [ ] 2.1 Add a weather service for NWS current conditions with timeout, refresh and silent failure, plus tests
- [ ] 2.2 Map conditions to snowy, cloudy or sunny effects, plus tests
- [ ] 2.3 Add the header weather widget with the snow toggle and unit tests

## 3. 3D scene

- [ ] 3.1 Apply environment lighting, shadows, atmosphere and stars in `TrackerScene`
- [ ] 3.2 Apply snowy, cloudy and sunny weather from the effects store
- [ ] 3.3 Add `arcgis-daylight`, `arcgis-compass` and `arcgis-navigation-toggle`, styled to match

## 4. 2D snow overlay

- [ ] 4.1 Add a pointer-transparent snow overlay for the 2D map driven by the effects store
- [ ] 4.2 Pause when hidden and cap particle count

## 5. Verification and docs

- [ ] 5.1 Update unit and e2e tests
- [ ] 5.2 Verify visually in 2D and 3D, with and without the Google mesh, including a mobile viewport
- [ ] 5.3 Update `README.md` and `.github/copilot-instructions.md`
