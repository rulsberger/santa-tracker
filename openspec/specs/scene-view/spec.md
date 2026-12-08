## Purpose

Shows the same routes, stops and sleigh in a 2D map or a 3D scene, with the 2D map as the default and the 3D scene loaded on demand.

## Requirements

### Requirement: 2D and 3D view toggle
The app SHALL provide a control to switch between a 2D map and a 3D scene. The 2D map SHALL be the default on every device, so visitors first see the routes by date. The chosen mode SHALL be remembered on the device. The toggle SHALL be hidden, and 3D never restored, if the device cannot run WebGL 2.

#### Scenario: Switch to 3D
- **WHEN** the user taps 3D
- **THEN** the scene replaces the map, showing the same night selection, selected street and sleigh position

#### Scenario: Return to 2D
- **WHEN** the user taps 2D
- **THEN** the map returns framed on the same area the scene was showing

#### Scenario: Cross-fade
- **WHEN** the view changes
- **THEN** the old view stays underneath, inert, while the new one fades in

### Requirement: Same content in both views
Both views SHALL draw the Fircrest boundary, both nights' routes with date labels, the stops, the traveled and upcoming parts of the active route, the selected-stop highlight and the sleigh, from the same shared builders and the same tracker state.

#### Scenario: Live update
- **WHEN** a new position arrives
- **THEN** the sleigh and traveled route update in the active view

### Requirement: Sleigh as a 3D object
In 3D the sleigh SHALL be rendered as a 3D object oriented along the direction of travel from the snapped route, not the raw GPS heading. In live mode it SHALL be the animated Santa model (see animated-santa-3d); the cone remains the fallback when the model is not requested or fails to load. Swapping the model SHALL require no change outside the symbol factory and the render node.

#### Scenario: Stopped vehicle
- **WHEN** the vehicle is stationary or GPS jitters
- **THEN** the object does not spin or jump

### Requirement: Credentials only for enhanced 3D
Without an ArcGIS API key the scene SHALL use OpenStreetMap tiles on flat ground and SHALL NOT request elevation, 3D buildings or any other service needing an ArcGIS credential. With an API key the scene MAY use the `osm-3d` basemap and world terrain. The Google photorealistic mesh is used only when explicitly configured (see scene-basemap-choice).

#### Scenario: Anonymous viewer in 3D
- **WHEN** an anonymous visitor with no API key configured opens the 3D view
- **THEN** no ArcGIS credential is requested or sent

#### Scenario: Keyed deployment
- **WHEN** an API key is configured
- **THEN** the scene may show terrain and 3D buildings under the routes

### Requirement: Phone-friendly 3D
The scene code SHALL load only when 3D is first requested (and be preloaded after the first idle), and the scene SHALL leave the SDK to choose its quality profile, to limit data use and battery drain.

#### Scenario: 2D-only visitor
- **WHEN** a visitor never taps 3D
- **THEN** the scene code is not needed to render the 2D view
