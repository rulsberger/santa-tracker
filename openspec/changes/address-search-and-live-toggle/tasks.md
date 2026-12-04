## 1. Config and state

- [ ] 1.1 Add night schedule (date, neighborhood), start time and distance thresholds (feet) to config
- [ ] 1.2 Add `liveEnabled` (from `?demo=live`) and `liveMode` observables with actions to `src/stores/state.ts`, plus store tests
- [ ] 1.3 Add search-result state (classification, point, nearest point) to the store, plus tests

## 2. Address classification

- [ ] 2.1 Implement nearest-route classification (on route / nearby / too far / outside Fircrest, tie handling) with distances in feet
- [ ] 2.2 Unit tests covering thresholds, overlap, tie, and outside-boundary cases

## 3. Live toggle

- [ ] 3.1 Add Live toggle component in the header: visible, disabled by default with hint, enabled with `?demo=live`
- [ ] 3.2 Gate sleigh, progress segments, ETA status, NightSwitcher and FindMyStreet chips on `liveMode`
- [ ] 3.3 Unit tests for the toggle component

## 4. Schedule mode map

- [ ] 4.1 Draw both nights' routes in distinct colors when live is off; add legend (North End Wed Dec 16, South End Thu Dec 17)
- [ ] 4.2 Keep 2D/3D parity for route display

## 5. Address search and popup

- [ ] 5.1 Add `arcgis-search` scoped to Fircrest, with explicit component import
- [ ] 5.2 On result: classify, place marker, draw connector line to nearest route point, open popup
- [ ] 5.3 Popup content per result kind (street, neighborhood, date "after 5:30 pm", distance in ft, outside message)
- [ ] 5.4 Clear search removes popup, marker and connector
- [ ] 5.5 Component unit tests for popup content

## 6. Verification and docs

- [ ] 6.1 Update e2e spec: disabled toggle, `?demo=live`, search flow
- [ ] 6.2 Run lint, typecheck, unit and e2e tests; verify visually via dev server
- [ ] 6.3 Update `README.md` features and `.github/copilot-instructions.md` architecture
