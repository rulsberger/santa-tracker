## MODIFIED Requirements

### Requirement: Pause Santa
In live mode with the URL parameter `debug` present, the "Where is Santa?" panel SHALL show a "Pause Santa" switch, off by default. While it is on, the sleigh SHALL hold its position in both views, the 3D Santa and the follow camera, so he can be inspected. Turning it off SHALL resume from the live position. The switch SHALL NOT appear in schedule mode, nor in live mode without `debug`.

#### Scenario: Pausing
- **WHEN** the viewer turns Pause Santa on
- **THEN** the sleigh marker, the 3D Santa and the follow camera hold still

#### Scenario: Resuming
- **WHEN** the viewer turns Pause Santa off
- **THEN** the sleigh continues from the tracker's current position

#### Scenario: Schedule mode
- **WHEN** the app is in schedule mode
- **THEN** no Pause Santa switch is shown

#### Scenario: Public live demo
- **WHEN** the app loads with `?demo=live` and no `debug` parameter
- **THEN** no Pause Santa switch is shown

#### Scenario: Debug live demo
- **WHEN** the app loads with `?demo=live&pause`
- **THEN** the Pause Santa switch is shown

## ADDED Requirements

### Requirement: Calm live route styling
In live mode the upcoming part of the active route SHALL be drawn as a thin solid line, clearly lighter than the visited and current parts, instead of dashes, so street labels beneath stay readable. In 2D the sleigh marker SHALL be large enough (at least 24px) and have enough contrast against the basemap to be found at the default zoom.

#### Scenario: Upcoming route
- **WHEN** live mode is on
- **THEN** the upcoming route is a thin solid line and street labels beneath remain legible

#### Scenario: Finding the sleigh
- **WHEN** the 2D map is at its default zoom in live mode
- **THEN** the sleigh marker is at least 24px and contrasts with the basemap
