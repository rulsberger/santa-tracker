# initial-load-gate Specification

## Purpose
Prevents users from seeing a half-drawn map or scene on first load by showing a loader until the app is fully ready, and, in live mode, until Santa is ready to travel.

## Requirements

### Requirement: Loader shown until the first view is ready
The system SHALL cover the map area with a loading indicator on first load and SHALL NOT show the map or scene until the app is ready.

#### Scenario: Cold start
- **WHEN** the app first loads
- **THEN** a full-stage loader with a status label is visible and the map or scene is not yet visible

#### Scenario: Ready
- **WHEN** all readiness conditions are met
- **THEN** the loader fades out and the view is fully drawn at the main zoom with no further redraw or camera jump

### Requirement: Readiness conditions
The app SHALL be ready only when the active view has drawn and is idle, and its initial camera move to the main extent has settled.

#### Scenario: Camera still moving
- **WHEN** the view has drawn but the initial camera move has not finished
- **THEN** the loader stays visible

### Requirement: Live mode waits for Santa
In live mode the app SHALL additionally wait for the first tracker snapshot, and in 3D for the Santa model to finish loading or fail.

#### Scenario: Live 3D, model loading
- **WHEN** live mode is on in 3D and the Santa model is still loading
- **THEN** the loader stays visible

#### Scenario: Model fails to load
- **WHEN** the Santa model fails to load
- **THEN** it counts as settled and the cone fallback is used

### Requirement: 3D waits for a sharp scene
A 3D scene SHALL count as drawn only once its terrain has loaded and, when the Google photorealistic mesh is configured, the mesh layer view exists and has stayed idle for a short quiet period (about 1 second), so the terrain and mesh do not visibly sharpen after the loader leaves. A 2D map SHALL count as drawn once it is ready, framed on the route and settled.

#### Scenario: Mesh still refining
- **WHEN** the scene's mesh is still loading tiles
- **THEN** the loader stays visible

### Requirement: Wait is bounded
The system SHALL reveal the view after at most about 10 seconds (2D) or 20 seconds (3D) on first load, and at most 15 seconds (2D) or 20 seconds (3D) on a view switch, even if readiness is not reached.

#### Scenario: Timeout
- **WHEN** the cap passes without full readiness
- **THEN** the loader fades out and the app is usable

### Requirement: Progress bar loader with reindeer
The loader SHALL be a progress bar with a reindeer team and sleigh running along it, driven by the real load stages (view ready, view drawn, live tracker snapshot and Santa model), with a message tied to the current stage. Its motion SHALL be a CSS transition so it keeps animating while the page renders, and it SHALL respect reduced-motion preferences. While a 3D scene is loading it SHALL rotate through extra messages.

#### Scenario: Stage messages
- **WHEN** the load moves from one stage to the next
- **THEN** the bar advances and the message changes to match

#### Scenario: Long 3D wait
- **WHEN** a 3D scene takes more than a few seconds to become ready
- **THEN** the loader cycles through different messages instead of showing one line

### Requirement: Loader on every view switch
The same loader SHALL cover the map area whenever the user switches between 2D and 3D, starting its bar from the beginning each time, and SHALL fade out when the incoming view has been revealed. Each view SHALL announce its reveal only once, so a late settle from another view cannot open the loader early.

#### Scenario: Switching views
- **WHEN** the user toggles 2D/3D after first load
- **THEN** the loader appears with a switching message and fades out only once the incoming view is drawn (or its cap passes)

### Requirement: No OSM tiles under the photorealistic mesh
When the Google mesh is the 3D basemap, the scene SHALL use an empty basemap beneath it, falling back to OSM tiles only if the mesh fails to load.

#### Scenario: Mesh fails
- **WHEN** the Google mesh layer fails to load
- **THEN** the scene falls back to the OSM basemap
