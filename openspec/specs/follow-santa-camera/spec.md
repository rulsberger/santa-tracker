## Purpose

Lets viewers of the live 3D tracker keep Santa in view automatically, with the camera facing his direction of travel, and makes the sleigh easy to spot with a labeled pointer.

## Requirements

### Requirement: Follow Santa toggle
In live mode, while the 3D view is active, the "Where is Santa?" panel SHALL show a switch labeled "Follow Santa". The switch SHALL be off by default and SHALL NOT appear in schedule mode or in the 2D view.

#### Scenario: Toggle visible in live 3D
- **WHEN** the app is in live mode and the 3D view is active
- **THEN** the "Where is Santa?" panel shows a "Follow Santa" switch in the off position

#### Scenario: Toggle absent in 2D
- **WHEN** the 2D view is active
- **THEN** no "Follow Santa" switch is shown

#### Scenario: Toggle absent in schedule mode
- **WHEN** the app is not in live mode
- **THEN** no "Follow Santa" switch is shown

### Requirement: Camera follows the sleigh
While Follow Santa is on and the sleigh has a position, the 3D camera SHALL stay centered on the sleigh, with its heading matching Santa's direction of travel along the route and a chase tilt that looks ahead along the route.

#### Scenario: 3D chase view
- **WHEN** Follow Santa is on and Santa moves
- **THEN** the camera keeps Santa centered, its heading matches his direction of travel, and the tilt is a chase angle

#### Scenario: Turning on while Santa has no position
- **WHEN** Follow Santa is turned on before Santa reports a position
- **THEN** the camera does not move, and starts following as soon as a position is available

#### Scenario: Stopped sleigh does not spin the view
- **WHEN** Santa is stopped or signal is lost
- **THEN** the camera heading stays at its last value

#### Scenario: Leaving 3D
- **WHEN** Follow Santa is on and the viewer switches to the 2D view
- **THEN** Follow Santa turns off and the 2D map behaves as before

### Requirement: Viewer navigation ends follow mode
If the viewer manually pans, rotates or tilts the 3D view while Follow Santa is on, the system SHALL turn Follow Santa off and reflect that in the switch. Camera movements made by the follow behavior itself SHALL NOT turn it off.

#### Scenario: User drags the scene
- **WHEN** Follow Santa is on and the viewer drags the scene
- **THEN** the switch turns off and the camera stops following

#### Scenario: Following does not cancel itself
- **WHEN** Follow Santa is on and the camera moves to track Santa
- **THEN** the switch stays on

### Requirement: Follow resets with live mode and framing changes
Follow Santa SHALL be off whenever live mode starts. Choosing a different night, showing all nights, or using the home control SHALL turn Follow Santa off so the requested framing is shown.

#### Scenario: Switching night
- **WHEN** Follow Santa is on and the viewer picks another night
- **THEN** Follow Santa turns off and the view frames that night's route

### Requirement: Santa pointer and label
In live mode, once Santa has a position, the 3D scene SHALL show a pointer and a text label reading "Santa" floating over the sleigh so it is distinguishable at any zoom, in addition to the sleigh object. The pointer SHALL hang from a leader line and keep a constant screen size. They SHALL move with the sleigh and be hidden whenever the sleigh is hidden.

#### Scenario: Pointer visible
- **WHEN** Santa has a position in the 3D scene
- **THEN** a labeled pointer floats above the sleigh and stays legible when zoomed out

#### Scenario: Hidden with the sleigh
- **WHEN** the sleigh is hidden (no position, or a different night is shown)
- **THEN** the pointer and label are hidden too
