## Purpose

Shows an animated 3D Santa at the sleigh position in the live 3D scene, with a safe fallback and controls for
pausing and replay speed.

## ADDED Requirements

### Requirement: Animated Santa replaces the sleigh cone in live 3D
In live mode the 3D scene SHALL draw an animated Santa standing on the ground at the smoothed sleigh position, facing
along the route, instead of the cone marker.

#### Scenario: Live mode in 3D
- **WHEN** live mode is on and the 3D view is shown
- **THEN** an animated Santa about 15 ft tall appears at the sleigh position and walks along the route

#### Scenario: Schedule mode
- **WHEN** live mode is off
- **THEN** no Santa model is drawn

### Requirement: Santa performs a parade routine
Santa SHALL cycle through walking, waving, thumbs-up and laughing clips, each played at its natural length with a
short cross-fade, and SHALL stay lit at any time of day.

#### Scenario: Routine loops
- **WHEN** a clip finishes
- **THEN** the next clip in the routine starts with a cross-fade and the routine repeats after the last

### Requirement: Fallback to the cone
If the Santa model cannot be loaded, the 3D scene SHALL keep drawing the cone marker.

#### Scenario: Model missing
- **WHEN** the model file is absent or fails to parse
- **THEN** an error is logged and the cone remains the sleigh marker

### Requirement: Ground placement
Santa's feet SHALL rest on the ground at his position and he SHALL NOT be drawn until the ground height is known.

#### Scenario: Terrain still loading
- **WHEN** the ground elevation has not yet been resolved
- **THEN** Santa is not drawn, and he appears once it is known

### Requirement: Pause Santa
The app SHALL provide a Pause Santa toggle that freezes the sleigh position for Santa, the 2D marker and the follow
camera.

#### Scenario: Paused
- **WHEN** the user turns Pause Santa on
- **THEN** the sleigh position stops advancing until it is turned off

### Requirement: Demo replay speed
The demo replay multiplier SHALL be settable with a `speed` URL parameter, defaulting to 12, where 1 is real time.

#### Scenario: Real-time replay
- **WHEN** the URL has `speed=1`
- **THEN** the demo route plays at real time

### Requirement: Closer follow camera
When the animated Santa is shown, the follow camera SHALL sit closer to him than it does for the cone.

#### Scenario: Follow Santa
- **WHEN** Follow Santa is on and the model is shown
- **THEN** the camera chases from the closer distance
