## Purpose

Keeps the 2D map and 3D scene responsive by bounding how much the app asks the SDK to draw and update.

## Requirements

### Requirement: Bounded route graphics
Each view SHALL draw a night's route with a small, fixed number of graphics that does not grow with the number of route segments. In live mode, progress (visited, current, upcoming) SHALL be shown by regrouping the route into those states, not by one graphic per segment.

#### Scenario: Live route graphic count
- **WHEN** the live layer is built for a night with hundreds of segments
- **THEN** the night contributes at most one route graphic per progress state, plus its stops and label

#### Scenario: Progress changes
- **WHEN** the tracker moves past a segment boundary
- **THEN** the visited, current and upcoming route graphics are updated and no other graphics are replaced

#### Scenario: Progress within a segment
- **WHEN** the tracker moves but stays inside the same segment
- **THEN** no route graphic is modified

### Requirement: Hidden nights cost nothing
Only the night being shown SHALL have its graphics visible to the view. Selecting another night SHALL show its graphics without rebuilding the map or scene.

#### Scenario: One night shown
- **WHEN** the view shows a single night
- **THEN** the other night's route graphics are not visible to the view

#### Scenario: All nights shown
- **WHEN** the schedule shows every night
- **THEN** every night's route is visible

### Requirement: No per-tick symbol churn
The sleigh symbol SHALL be replaced only when its heading changes by at least a few degrees, not on every tracker update.

#### Scenario: Steady heading
- **WHEN** consecutive tracker updates produce the same heading within the threshold
- **THEN** the sleigh symbol is not replaced and only its position changes

### Requirement: Bounded 3D environment cost
The 3D view SHALL leave the SceneView `qualityProfile` to the SDK's automatic choice, and SHALL NOT enable snow cover on any basemap, and SHALL NOT enable direct shadows while the Flat or Photorealistic basemap is selected, except in live mode, where shadows stay on because the SDK skips the Santa render node when the shadow pass is off.

#### Scenario: Flat basemap
- **WHEN** the Flat basemap is selected outside live mode
- **THEN** direct shadows are disabled and snow cover is never enabled

#### Scenario: Live mode
- **WHEN** live mode is on with the animated Santa
- **THEN** direct shadows stay on for every basemap

#### Scenario: Photorealistic basemap
- **WHEN** the Photorealistic basemap is selected
- **THEN** the effects follow the weather and time of day as before

### Requirement: Valid tile requests
The OSM basemap SHALL NOT request tile levels OSM does not serve.

#### Scenario: Zoomed in
- **WHEN** the viewer zooms past the last OSM level
- **THEN** the view reuses the last level and issues no failing tile requests

### Requirement: Routes visible over every 3D basemap
Routes, stops and the sleigh in the 3D view SHALL remain visible and aligned with the surface under them for each basemap choice.

#### Scenario: Photorealistic mesh
- **WHEN** the Photorealistic basemap is selected
- **THEN** routes are not hidden under the mesh surface
