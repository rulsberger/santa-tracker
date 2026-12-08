## Purpose
Make the 3D scene feel like a winter night in Fircrest with lighting, atmosphere, navigation controls and snow, and show snow on the 2D map while Santa visits.

## ADDED Requirements

### Requirement: Scene lighting and atmosphere
The 3D scene SHALL render with the SDK environment enabled: sun lighting with shadows, atmosphere and stars. The lighting time SHALL default to the Santa visit evening (after 5:30 pm Pacific on the active night) and SHALL be adjustable with the daylight control.

#### Scenario: Default evening lighting
- **WHEN** the 3D view opens
- **THEN** the scene is lit as the evening of the active night with shadows and stars visible

#### Scenario: Adjusting daylight
- **WHEN** the user changes the daylight control
- **THEN** the scene lighting updates to the chosen time

### Requirement: Navigation controls
The 3D view SHALL provide a compass and a navigation toggle so users can reset north and switch between pan and rotate.

#### Scenario: Compass resets heading
- **WHEN** the user activates the compass
- **THEN** the camera heading returns to north

### Requirement: Snow in the 3D scene
The 3D scene SHALL show snowy weather when snow is active. Snow SHALL become active automatically when live mode starts and SHALL be controllable by the user at any time. The scene SHALL default to the weather effect derived from the current Fircrest weather.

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
The 2D map SHALL show a lightweight snow overlay while snow is active in live mode, and SHALL share the same on/off state as the 3D scene.

#### Scenario: Snow in 2D during the visit
- **WHEN** live mode is active in the 2D view
- **THEN** a snow overlay is shown above the map and does not block map interaction

### Requirement: Reduced motion and performance
The snow overlay and 3D weather SHALL be disabled when the user prefers reduced motion, and the effects SHALL fail without breaking the map.

#### Scenario: Reduced motion
- **WHEN** the system setting prefers reduced motion
- **THEN** snow is off by default and the user can still turn it on
