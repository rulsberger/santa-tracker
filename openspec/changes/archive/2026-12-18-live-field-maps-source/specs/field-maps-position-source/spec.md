## Purpose

Defines how the app reads Santa's real position from a hosted feature layer fed by a phone (ArcGIS Field Maps location sharing, or a similar layer), and how it keeps the sleigh moving believably between sparse fixes.

## ADDED Requirements

### Requirement: Measured position comes from a configured layer
When live mode is on (go-live flag) and a position layer URL is configured, the app SHALL take the sleigh position from the newest point in that layer instead of the clock estimate. The layer SHALL be queried anonymously from the browser, with no token and no intermediate server. Without a configured layer, the clock estimate SHALL be used as before.

#### Scenario: Layer configured and live
- **WHEN** the go-live flag is on and a layer URL is configured
- **THEN** the sleigh, progress and ETAs follow the newest point in the layer

#### Scenario: No layer configured
- **WHEN** the go-live flag is on and no layer URL is configured
- **THEN** the sleigh follows the clock estimate

### Requirement: Newest point only, by device time
Each poll SHALL read only the newest point, ordered by the device's own position timestamp, and use that timestamp (not the time the app received it) as the fix time. A point with the same or an older timestamp than one already used SHALL be ignored. The point's coordinates SHALL be read as longitude and latitude, and its reported speed as metres per second and its horizontal accuracy as metres.

#### Scenario: New point
- **WHEN** a poll returns a point with a newer timestamp
- **THEN** it is accepted as a fix at that timestamp

#### Scenario: Unchanged point
- **WHEN** a poll returns the same timestamp as the previous poll
- **THEN** no new fix is produced

#### Scenario: Field names
- **WHEN** the layer uses different field names (for example a QuickCapture layer) and they are configured
- **THEN** the same behavior applies using the configured fields

### Requirement: Polling cadence and failures
While live, the app SHALL poll about every 3 seconds, with random spread between viewers, and SHALL slow down while the tab is hidden and catch up immediately when it is shown again. A failed poll SHALL NOT clear the last known position; polling SHALL back off and recover on its own. No polling SHALL happen while live mode is off.

#### Scenario: Hidden tab
- **WHEN** the tab is hidden
- **THEN** polling slows, and one poll runs immediately when the tab is shown again

#### Scenario: Network failure
- **WHEN** a poll fails
- **THEN** the sleigh keeps its last position and polling retries with backoff

#### Scenario: Not live
- **WHEN** live mode is off
- **THEN** the layer is not queried

### Requirement: Movement between fixes
Between fixes the drawn sleigh SHALL keep moving along the route at the last reported speed, capped at the tracker's maximum plausible speed, for at most about 70 seconds after the last fix. It SHALL NOT move backward when the next fix arrives: it SHALL hold or slow until the new fix catches up, unless the tracker confirms a real reversal. A reported speed of zero SHALL hold the sleigh still. The drawn position SHALL never pass the end of the route.

#### Scenario: Gap between fixes
- **WHEN** fixes arrive 60 seconds apart at 12 mph
- **THEN** the sleigh moves continuously along the route in between instead of standing still and jumping

#### Scenario: Prediction overshoots
- **WHEN** the next fix is behind where the sleigh was drawn
- **THEN** the sleigh holds still until the fix catches up, with no backward motion

#### Scenario: Stopped
- **WHEN** the last fix reports a speed of zero
- **THEN** the sleigh does not advance

#### Scenario: Long silence
- **WHEN** more than about 70 seconds pass without a new fix
- **THEN** the sleigh stops advancing

### Requirement: Stale signal
The app SHALL report a lost signal when no fix has arrived for longer than the configured stale threshold (default 150 seconds, enough to miss one 60-second fix), and the status SHALL then say how long ago Santa was last seen. Fresh fixes SHALL clear the state.

#### Scenario: Signal lost
- **WHEN** no new fix arrives for longer than the threshold
- **THEN** the status shows signal lost with the time since the last fix

#### Scenario: Recovery
- **WHEN** a new fix arrives
- **THEN** the status returns to live

### Requirement: Test drive on any streets
A debug option SHALL allow the first fix to be anywhere along the route, so a drive of a few streets can be tested, and it SHALL be off by default.

#### Scenario: Mid-route start
- **WHEN** the debug option is on and the first fix is on a street in the middle of the route
- **THEN** the tracker starts there instead of waiting for the route start

#### Scenario: Default
- **WHEN** the debug option is not set
- **THEN** the first fix must be near the route start as today
