## Purpose

Controls whether the app shows the static two-night schedule (the launch mode) or Santa's live position and ETAs, so the app is useful before a live position feed exists and the live experience can still be demonstrated with synthetic data.

## Requirements

### Requirement: Schedule is the default mode
The app SHALL start in schedule mode. Live mode SHALL be enabled once, at load, by the URL query parameter `demo=live`, and SHALL have no UI control to turn it on or off.

#### Scenario: Default launch
- **WHEN** the app loads without a `demo` URL parameter
- **THEN** the app is in schedule mode and no live controls are shown

#### Scenario: Demo URL
- **WHEN** the app loads with `?demo=live`
- **THEN** the app starts in live mode and the header shows the LIVE status chip

### Requirement: Live mode uses synthetic data only
The demo replay (`demo=live`) SHALL be driven only by the synthetic demo position source, and no request SHALL be made to a live position service. Live mode started by the go-live flag SHALL use the clock estimate, or measured fixes from the configured position layer when one is set. The demo replay multiplier SHALL default to 12 virtual seconds per real second and SHALL be set by the `speed` query parameter, where `speed=1` plays at real time.

#### Scenario: No real feed contacted
- **WHEN** live mode is on through `?demo=live`
- **THEN** positions come from the synthetic demo source and no position layer is queried

#### Scenario: Measured fixes
- **WHEN** live mode is on through the go-live flag and a position layer is configured
- **THEN** positions come from that layer

#### Scenario: Replay speed
- **WHEN** the app loads with `?demo=live&speed=1`
- **THEN** the demo replays at real time

### Requirement: Schedule mode shows both nights
When live mode is off, the map SHALL show both nights' routes, visually distinguished, with a legend naming each neighborhood and date (North End: Wednesday Dec 16; South End: Thursday Dec 17). The night switcher SHALL filter the routes to one night or all, in both modes.

#### Scenario: Both routes visible
- **WHEN** live mode is off
- **THEN** the Wednesday and Thursday routes are both drawn with different colors and a legend

#### Scenario: No ETA in schedule mode
- **WHEN** live mode is off
- **THEN** no sleigh position, status card or ETA is shown

### Requirement: Live mode keeps the ETA experience
When live mode is on, the app SHALL show the sleigh position, route progress and ETAs for the selected night, with the status card and the find-my-street picker in the "Where is Santa?" panel.

#### Scenario: Live on
- **WHEN** the app is in live mode
- **THEN** the sleigh, progress segments and ETA status appear for the selected night

### Requirement: Pause Santa
In live mode the "Where is Santa?" panel SHALL show a "Pause Santa" switch, off by default. While it is on, the sleigh SHALL hold its position in both views, the 3D Santa and the follow camera, so he can be inspected. Turning it off SHALL resume from the live position. The switch SHALL NOT appear in schedule mode.

#### Scenario: Pausing
- **WHEN** the viewer turns Pause Santa on
- **THEN** the sleigh marker, the 3D Santa and the follow camera hold still

#### Scenario: Resuming
- **WHEN** the viewer turns Pause Santa off
- **THEN** the sleigh continues from the tracker's current position

#### Scenario: Schedule mode
- **WHEN** the app is in schedule mode
- **THEN** no Pause Santa switch is shown
