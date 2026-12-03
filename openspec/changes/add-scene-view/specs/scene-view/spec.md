## ADDED Requirements

### Requirement: 2D and 3D view toggle
The app SHALL provide a control to switch between a 2D map and a 3D scene. The 2D map SHALL be the default on every device, so visitors first see the routes by date. The chosen mode SHALL be remembered on the device. The toggle SHALL be hidden if the device cannot run WebGL 2.

#### Scenario: Switch to 3D
- **WHEN** the user taps 3D
- **THEN** the scene replaces the map, showing the same night selection, selected street and sleigh position

#### Scenario: Return to 2D
- **WHEN** the user taps 2D
- **THEN** the map returns framed on the same area the scene was showing

### Requirement: Same content in both views
Both views SHALL draw the Fircrest boundary, both nights' routes with date labels, the stops, the traveled and upcoming parts of the active route, the selected-stop highlight and the sleigh, from the same shared builders and the same tracker state.

#### Scenario: Live update
- **WHEN** a new position arrives
- **THEN** the sleigh and traveled route update in the active view

### Requirement: Sleigh as a 3D object
In 3D the sleigh SHALL be rendered as a 3D object symbol oriented along the direction of travel from the snapped route, not the raw GPS heading. A placeholder primitive (cone or box) SHALL be used until a glTF model is supplied, and swapping the model SHALL require no change outside the symbol factory.

#### Scenario: Stopped vehicle
- **WHEN** the vehicle is stationary or GPS jitters
- **THEN** the object does not spin or jump

### Requirement: No credentials or metered services in 3D
The scene SHALL use the OpenStreetMap basemap on flat ground and SHALL NOT request elevation, 3D buildings or any other service needing an ArcGIS credential.

#### Scenario: Anonymous viewer in 3D
- **WHEN** an anonymous visitor opens the 3D view
- **THEN** no ArcGIS credential is requested or sent

### Requirement: Phone-friendly 3D
The scene code SHALL load only when 3D is first requested, and on phones SHALL disable shadows and lighting extras to limit data use and battery drain.

#### Scenario: 2D-only visitor
- **WHEN** a visitor never taps 3D
- **THEN** the scene code is not downloaded
