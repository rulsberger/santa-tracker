## 1. Configuration

- [x] 1.1 Add optional `trackServiceUrl` to `AppConfig` and set it in `config.dev.ts`
- [ ] 1.2 Confirm the production service URL and whether it is public; set it in `config.prod.ts`
- [ ] 1.3 Blocked: the dev proxy serves layer metadata but every data query returns `500 CONT_0044`; fix the proxy or its source layer access, then confirm real features load in live mode

## 2. Layers

- [x] 2.1 Add `buildTrackLayers` (Track Lines `/2`, Last Known Locations `/1`, 15 second refresh)
- [x] 2.2 Add the layers in `buildNightsLayers` and show them only in `setLive`
- [x] 2.3 Pass `trackServiceUrl` from both `TrackerMap` and `TrackerScene`
- [ ] 2.4 Verify no requests to the service in schedule mode and no breakage when the service fails

## 3. Presentation and integration

- [ ] 3.1 Style the track line and last known location to match the festive theme (2D and 3D)
- [ ] 3.2 Decide how the service position relates to the synthetic position source and the tracker store
- [ ] 3.3 Add unit tests for `buildNightsLayers` with and without a service URL

## 4. Docs

- [ ] 4.1 Document `trackServiceUrl` in `README.md` and `.github/copilot-instructions.md`
