## ADDED Requirements

### Requirement: Source-independent position feed
The app SHALL obtain vehicle fixes through a single position-source contract, so the ingest mechanism (hosted layer, relay, simulator) can change without changing the engine or UI. Each fix SHALL carry time, longitude, latitude, and optional accuracy.

#### Scenario: Swap source
- **WHEN** the configured source changes from the simulator to a hosted layer
- **THEN** the engine and UI work unchanged

### Requirement: History then live
A source SHALL first provide the night's earlier fixes in time order, then deliver new fixes as they appear, without repeating any.

#### Scenario: Mid-event load
- **WHEN** the app starts after the event began
- **THEN** earlier fixes are delivered first, then only new fixes

### Requirement: Polling cadence and backoff
A polling source SHALL poll every 10 to 15 s, pause or slow to 60 s when the tab is hidden and fetch the gap immediately on return, and back off exponentially to 60 s on errors, reporting a reconnecting status.

#### Scenario: Hidden tab
- **WHEN** the tab is hidden for several minutes and becomes visible
- **THEN** polling resumes immediately with a catch-up fetch

### Requirement: Mock source for development
A mock source SHALL replay simulator output at a configurable speed, so the whole app can be run and tested with no ArcGIS layer.

#### Scenario: Offline demo
- **WHEN** the app runs with the mock source
- **THEN** the sleigh moves along the route and all states can be reached without network access to ArcGIS
