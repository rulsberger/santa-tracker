## Purpose

Controls whether the app shows Santa's live position and ETAs or the static two-night schedule, so the app is useful
before a live position feed exists and the live experience can still be demonstrated.

## ADDED Requirements

### Requirement: Live toggle is visible but disabled by default
The app SHALL display a Live toggle that is disabled and off unless demo mode is enabled. A disabled toggle SHALL
explain why (for example, "Available on the night").

#### Scenario: Default launch
- **WHEN** the app loads without a `demo` URL parameter
- **THEN** the Live toggle is visible, disabled, and off
- **AND** a hint explains that live tracking is available on the night

#### Scenario: Disabled toggle cannot be activated
- **WHEN** the user clicks or keyboard-activates the disabled Live toggle
- **THEN** the app stays in schedule mode

### Requirement: Demo mode enables Live with synthetic data
The app SHALL enable the Live toggle when the URL contains `demo=live`, and SHALL drive live mode from synthetic
position data only.

#### Scenario: Demo URL
- **WHEN** the app loads with `?demo=live`
- **THEN** the Live toggle is enabled and the user can turn it on and off

#### Scenario: No real feed contacted
- **WHEN** live mode is on
- **THEN** positions come from the synthetic demo source and no request is made to a live position service

### Requirement: Schedule mode shows both nights
When live mode is off, the map SHALL show both nights' routes simultaneously, visually distinguished, with a legend
naming each neighborhood and date (North End: Wednesday Dec 16; South End: Thursday Dec 17).

#### Scenario: Both routes visible
- **WHEN** live mode is off
- **THEN** the Wednesday and Thursday routes are both drawn with different colors and a legend

#### Scenario: No ETA in schedule mode
- **WHEN** live mode is off
- **THEN** no sleigh position or ETA is shown

### Requirement: Live mode keeps the ETA experience
When live mode is on, the app SHALL show the sleigh position, route progress and ETAs for the selected night.

#### Scenario: Switching to live
- **WHEN** the user turns Live on in demo mode
- **THEN** the sleigh, progress segments and ETA status appear for the selected night
