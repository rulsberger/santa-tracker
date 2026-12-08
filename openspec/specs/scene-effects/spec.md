## Purpose
Make the 3D scene feel like a winter night in Fircrest with lighting, atmosphere, navigation controls and snow, and show snow on the 2D map while Santa visits.

## Requirements

### Requirement: Scene lighting and atmosphere
The 3D scene SHALL render with the SDK environment enabled: sun lighting, atmosphere and stars. The lighting time SHALL default to midday (12:30 Pacific) on the active night's date (the first night's when all are shown), because midday reads better than night, and SHALL be adjustable with the daylight control. Direct shadows are governed by the scene-performance spec.

#### Scenario: Default lighting
- **WHEN** the 3D view opens
- **THEN** the scene is lit as midday of the active night's date, with atmosphere and stars enabled

#### Scenario: Night changes
- **WHEN** the viewer picks another night
- **THEN** the lighting date moves to that night without rebuilding the scene

#### Scenario: Adjusting daylight
- **WHEN** the user changes the daylight control
- **THEN** the scene lighting updates to the chosen time

### Requirement: Navigation controls
The 3D view SHALL provide a compass and a navigation toggle so users can reset north and switch between pan and rotate.

#### Scenario: Compass resets heading
- **WHEN** the user activates the compass
- **THEN** the camera heading returns to north

### Requirement: Snow in the 3D scene
The 3D scene SHALL show snowy weather when snow is active. Snow SHALL be active, in order of precedence: as the user chose, else in live mode, else when the current Fircrest weather is snow. Reduced motion suppresses the automatic cases only. When snow is not active the scene shows cloudy or sunny according to the weather, with falling snow only (no snow cover). The user MAY control snow at any time, and the choice is kept until live mode next starts.

#### Scenario: Parade starts
- **WHEN** live mode becomes active
- **THEN** snow starts falling in the 3D scene

#### Scenario: User toggles snow
- **WHEN** the user turns snow on or off
- **THEN** the scene weather changes immediately and the choice is kept until live mode next starts

#### Scenario: Default from real weather
- **WHEN** the app loads outside live mode and the user has not chosen
- **THEN** the effect matches the current Fircrest weather condition

### Requirement: Snow overlay on the 2D map
The 2D map SHALL show a lightweight snow overlay whenever snow is active (live mode, snowy weather or the user's choice), and SHALL share the same on/off state as the 3D scene. The overlay SHALL NOT take pointer events and SHALL pause while the tab is hidden.

#### Scenario: Snow in 2D during the visit
- **WHEN** snow is active in the 2D view
- **THEN** a snow overlay is shown above the map and does not block map interaction

#### Scenario: Snow outside live mode
- **WHEN** the user turns snow on in schedule mode
- **THEN** the 2D overlay shows

#### Scenario: Hidden tab
- **WHEN** the tab is hidden
- **THEN** the overlay stops animating

### Requirement: Reduced motion and performance
The snow overlay and 3D weather SHALL be disabled when the user prefers reduced motion, and the effects SHALL fail without breaking the map.

#### Scenario: Reduced motion
- **WHEN** the system setting prefers reduced motion
- **THEN** snow is off by default and the user can still turn it on
