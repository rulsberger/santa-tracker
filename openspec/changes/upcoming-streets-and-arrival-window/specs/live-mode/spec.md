## RENAMED Requirements

- FROM: `### Requirement: Live mode uses synthetic data only`
- TO: `### Requirement: Live mode position sources`

## MODIFIED Requirements

### Requirement: Schedule is the default mode
The app SHALL start in schedule mode. Live mode SHALL be enabled either at load by the URL query parameter `demo=live` (a preview using synthetic data) or when the go-live flag is on, and SHALL have no UI control to turn it on or off. A page started with `demo=live` SHALL show a "Demo replay" label.

#### Scenario: Default launch
- **WHEN** the app loads without a `demo` URL parameter and the go-live flag is off
- **THEN** the app is in schedule mode and no live controls are shown

#### Scenario: Demo URL
- **WHEN** the app loads with `?demo=live`
- **THEN** the app starts in live mode, the header shows the LIVE status chip and a "Demo replay" label is visible

#### Scenario: Go-live flag
- **WHEN** the go-live flag turns on while the app is open without `demo=live`
- **THEN** the app enters live mode without a reload

### Requirement: Live mode position sources
Live mode SHALL take its positions from the synthetic demo source when started with `demo=live`, and otherwise from the clock-estimated position source (or a real position source when one exists). The only network request live mode itself makes is the go-live flag file. The demo replay multiplier SHALL default to 12 virtual seconds per real second and SHALL be set by the `speed` query parameter, where `speed=1` plays at real time.

#### Scenario: No real feed contacted
- **WHEN** live mode is on and no real position source exists
- **THEN** positions come from the synthetic demo source or the clock estimate and no live position service is requested

#### Scenario: Demo preview
- **WHEN** the app is loaded with `?demo=live`
- **THEN** positions come from the synthetic demo source and the go-live flag does not change them

#### Scenario: Flag-driven live
- **WHEN** live mode starts from the go-live flag
- **THEN** positions come from the estimated source and are labelled as estimated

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
- **THEN** no sleigh position, status card or live ETA is shown, while the countdown and the scheduled arrival window for a searched address are

### Requirement: Live mode keeps the ETA experience
When live mode is on, the app SHALL show the sleigh position, route progress and ETAs for the selected night, with the status card and the upcoming-streets list in the "Where is Santa?" panel.

#### Scenario: Live on
- **WHEN** the app is in live mode
- **THEN** the sleigh, progress segments, upcoming streets and ETA status appear for the selected night
