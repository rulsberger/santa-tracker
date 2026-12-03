## ADDED Requirements

### Requirement: Mobile-first layout
The app SHALL present a full-height map with a bottom sheet on phones (600 px and narrower) and a floating card at the top right on wider screens. The sheet SHALL support peek, half and full snaps and SHALL NOT be covered by the footer.

#### Scenario: Phone at half snap
- **WHEN** the app loads on a 390 px wide screen
- **THEN** the night switcher, the status message and "Find my street" are visible without scrolling

### Requirement: Three-way night switcher
The app SHALL provide a segmented control with Fircrest, North End and South End. Fircrest SHALL be the default and SHALL show both nights' routes, each annotated with its date, within the city boundary. Choosing a night SHALL zoom the map to that night's route; choosing Fircrest SHALL zoom to the city boundary.

#### Scenario: Pick a night
- **WHEN** the user taps South End
- **THEN** the map fits the South End route, tracking follows that night, and any selected street is cleared

### Requirement: Find my street
The app SHALL let the user pick a stop from a chip row or by tapping the map (nearest stop within 32 px) and SHALL show a plain-language result: not started, N stops away with an ETA range, at the stop, passed, or signal lost. Times SHALL be shown as ranges, never as a single precise minute.

#### Scenario: Tap near a stop
- **WHEN** the user taps within 32 px of a stop
- **THEN** that stop is highlighted and its result is shown

### Requirement: Status states
The app SHALL show one of not started, live, signal lost, or finished, with a progress bar and percent complete, and SHALL label the data as estimated and unofficial.

#### Scenario: Signal lost
- **WHEN** no fix arrives for the stale threshold
- **THEN** the status shows signal lost and results say so instead of counting down

### Requirement: No metered ArcGIS services in the browser
The map SHALL use an OpenStreetMap basemap and bundled boundary data, and the browser SHALL NOT call geocoding, routing or other credit-consuming services.

#### Scenario: Anonymous viewer
- **WHEN** an anonymous visitor loads the app
- **THEN** no ArcGIS credential is requested or sent
