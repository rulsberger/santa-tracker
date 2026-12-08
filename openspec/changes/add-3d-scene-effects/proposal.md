## Why

The 3D view is a flat satellite-style mesh. Santa's visit is a night-time winter event in Fircrest, so the scene should feel like it: night lighting, atmosphere, and snow that falls when Santa arrives. Residents should also be able to see the real weather in Fircrest and play with the effects.

## What Changes

- Enable SDK 3D environment features in the 3D scene: daylight/night lighting with shadows, atmosphere and stars, a compass and navigation toggle.
- Add a weather effect that can be snowy, cloudy or sunny; it defaults to the real current weather in Fircrest and switches to snow when the parade starts (live mode).
- Add a small current-weather widget in the header (temperature and condition from the National Weather Service) with a control to make it snow.
- Show a snow overlay on the 2D map while Santa is visiting (live mode), with the same user control.

## Capabilities

### New Capabilities
- `scene-effects`: 3D lighting, atmosphere and navigation controls, plus the snow and weather behavior in 3D and the 2D snow overlay.
- `fircrest-weather`: fetching and displaying the current Fircrest weather and mapping it to an effect.

### Modified Capabilities

## Impact

- `src/components/TrackerScene` (environment, weather, lighting, navigation components), `src/components/TrackerMap` (snow overlay), `src/components/AppHeader` (weather widget), a new weather service module, `src/stores` (effect state).
- New outbound request to `api.weather.gov` (no key; needs a User-Agent-free, CORS-friendly call and graceful failure).
- Performance on low-end phones: effects must be switchable and degrade gracefully.
- Docs: `README.md` features and `.github/copilot-instructions.md` architecture.
