## Context

The 3D view is an `<arcgis-scene>` built from a `Map` in `TrackerScene`, with the Google mesh when an ArcGIS key is present and flat ground otherwise. The 2D view is an `<arcgis-map>`. Live mode is a store flag (`?demo=live` for now). Components are web components; state is MobX.

## Goals / Non-Goals

**Goals:**
- Lighting, atmosphere, shadows, compass and navigation toggle in 3D.
- Snow in 3D and a cheap snow overlay in 2D, sharing one state.
- Real Fircrest weather in a header widget that drives the default effect.

**Non-Goals:**
- Precipitation radar or forecasts.
- Weather at the sleigh's position.
- Sound effects.

## Decisions

- **SDK primitives:** use `scene.environment` (`SnowyWeather`, `CloudyWeather`, `SunnyWeather`, lighting date, atmosphere, stars) and the `arcgis-daylight`, `arcgis-compass` and `arcgis-navigation-toggle` components. Each is imported individually per the repo convention.
- **Single effect store:** a new MobX `effects` store holds `snow` (user override or automatic), `weather` and `lightingTime`. Both views read it; the 3D scene applies it to `environment.weather`, the 2D overlay renders from it.
- **2D snow:** a CSS/canvas overlay above the map with `pointer-events: none`, capped particle count, paused when the tab is hidden and disabled for reduced motion. The SDK has no 2D weather.
- **Weather source:** the NWS API (`api.weather.gov/points/{lat},{lon}` then the nearest station's latest observation). It needs no key and sends `Access-Control-Allow-Origin: *`. Confirmed: station KTIW (Tacoma Narrows) is the nearest, and its latest observation returns a text description and temperature in °C. NWS is the only source; failures hide the widget rather than switching providers.
- **Default effect:** real weather when not live; snowy when live starts; the user toggle wins until live next starts.
- **Lighting time:** set from the active night's date at 6 pm Pacific so shadows and stars look right during the visit.

## Risks / Trade-offs

- Performance on phones with the Google mesh plus weather and shadows: ship a single switch to disable effects and test on a mid-range phone.
- NWS observations can be stale or missing fields: treat null values as unknown and use the default effect.
- Snow over the Google mesh may reduce readability of the route: keep particle density low and verify visually.
- Shadows and atmosphere need the ArcGIS key path; without it the flat-ground scene shows only weather and lighting.
