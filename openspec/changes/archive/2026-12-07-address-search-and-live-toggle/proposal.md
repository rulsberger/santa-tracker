## Why

At launch there is no live position feed, so the app can't show Santa's location or ETAs. Residents still need a useful
answer: "When does Santa come to my street?" We need an address lookup that works without live data, and a Live mode we
can demo with synthetic data now and enable later without rework.

## What Changes

- Add a **Live toggle** to the UI. It is visible but disabled by default (hint: available on the night). The URL
  parameter `?demo=live` enables it and drives it with synthetic data.
- When Live is off (default), show **both nights' routes** at once, with a legend (Wednesday Dec 16 = North End,
  Thursday Dec 17 = South End).
- Add **address search** using the ArcGIS `arcgis-search` web component, scoped to Fircrest. The result is snapped to the
  nearest route (by distance in feet) rather than tested against neighborhood polygons, so overlapping neighborhoods
  resolve cleanly.
- Show a **popup** for the result with the street, neighborhood (North/South End), and "Santa will pass on <date> after
  5:30 pm!". No ETA while Live is off.
- For addresses not on a route, show the distance in feet to the nearest route segment and draw a straight line to it.
  Addresses outside the Fircrest boundary get "Santa only visits Fircrest".
- When Live is on, the existing ETA experience is unchanged.
- Add a static night → date/neighborhood table and distance thresholds (150 ft on route, 800 ft nearby) to config.

## Capabilities

### New Capabilities

- `live-mode-toggle`: The Live toggle's states (disabled default, demo-enabled via URL parameter) and how it switches
  the map between the two-night schedule view and the live/ETA view.
- `address-lookup`: Address search, nearest-route matching, distance classification (on route / nearby / outside), the
  result popup, and the connector line.

### Modified Capabilities

<!-- None: no existing spec covers tracker behavior. -->

## Impact

- Code: `src/components/App`, `src/components/AppHeader`, `src/components/TrackerMap` (both-route layers, result
  graphics, popup), `src/components/TrackerScene` (toggle parity), `src/components/FindMyStreet` (replaced or reduced),
  new component(s) for the Live toggle and address search, `src/stores/` (new `liveMode` and search-result state),
  `src/config*.ts` (dates, thresholds), `src/data/routes/*`.
- Dependencies: no new packages; imports `@arcgis/map-components/components/arcgis-search`.
- Tests: new unit tests for distance classification and stores; e2e update for toggle and search flow.
- Docs: `README.md` features and `.github/copilot-instructions.md` architecture.
