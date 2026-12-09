## MODIFIED Requirements

### Requirement: Snow overlay on the 2D map
The 2D map SHALL show a lightweight snow overlay whenever snow is active (live mode, snowy weather or the user's choice), and SHALL share the same on/off state as the 3D scene. The flakes SHALL be visible against both the light and the dark basemap (a light flake with a soft darker edge or shadow). The overlay SHALL NOT take pointer events and SHALL pause while the tab is hidden.

#### Scenario: Snow in 2D during the visit
- **WHEN** snow is active in the 2D view
- **THEN** a snow overlay is shown above the map and does not block map interaction

#### Scenario: Snow on a light map
- **WHEN** snow is active over the light basemap
- **THEN** individual flakes can be seen against the pale background

#### Scenario: Snow outside live mode
- **WHEN** the user turns snow on in schedule mode
- **THEN** the 2D overlay shows

#### Scenario: Hidden tab
- **WHEN** the tab is hidden
- **THEN** the overlay stops animating

## ADDED Requirements

### Requirement: Snow switch is clearly labeled
The header SHALL label the snow control so its purpose is clear to sighted and screen-reader users (a snowflake icon plus the text "Snow", with an accessible name that states it turns falling snow on or off), and it SHALL expose its on/off state.

#### Scenario: Reading the control
- **WHEN** a screen reader reaches the snow switch
- **THEN** it announces a name that says it controls falling snow and whether it is on
