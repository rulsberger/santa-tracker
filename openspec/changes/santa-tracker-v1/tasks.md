## 1. Route progress engine (branch feat/progress-engine)

- [x] 1.1 Route geometry, chainage, slicing
- [x] 1.2 Continuity snapping, progress, jitter and reversal handling
- [x] 1.3 States: not started, live, signal lost, detour, finished
- [x] 1.4 Per-address status with repeated passes
- [x] 1.5 Unit tests on a synthetic spur/loop/repeat route
- [x] 1.6a ETA range for the selected stop (etaRange, formatEta)
- [ ] 1.6b Smoothing with hysteresis and ETAs for all stops

## 2. Track simulator

- [x] 2.1 Drive generator: speed, jitter, dwells, dropouts with burst, detour, seed
- [ ] 2.2 CLI to replay a GPX or recorded track into a mock layer server
- [ ] 2.3 Rehearsal mode against a test hosted layer

## 3. Position source (branch feat/position-source)

- [x] 3.1 Source contract and fix type
- [x] 3.2 Mock source driven by the simulator, with speed control
- [ ] 3.3 Polling source with hidden-tab pause and exponential backoff
- [ ] 3.4 Hosted-layer adapter (history paging, OBJECTID cursor) once ingest path is decided

## 4. Tracker UI (branch feat/tracker-ui)

- [x] 4.1 Map: sleigh, traveled and upcoming route, start and end markers
- [x] 4.2 Status chip and states
- [x] 4.3 Find my street: street chips, map tap, result line (search and use-location deferred; no client geocoding)
- [x] 4.4 Fircrest holiday theme
- [ ] 4.5 Accessibility pass (contrast, focus order, screen-reader labels on the map)

## 5. Data and route preparation

- [ ] 5.1 Decide ingest path and publish public layers
- [ ] 5.2 Route preparation script from PD GIS lines
