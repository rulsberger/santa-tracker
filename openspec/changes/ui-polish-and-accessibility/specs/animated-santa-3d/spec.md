## MODIFIED Requirements

### Requirement: Pause Santa
The app SHALL provide a Pause Santa toggle, available only in live mode with the `debug` URL parameter (see live-mode), that freezes the sleigh position for Santa, the 2D marker and the follow
camera.

#### Scenario: Paused
- **WHEN** the user turns Pause Santa on
- **THEN** the sleigh position stops advancing until it is turned off
