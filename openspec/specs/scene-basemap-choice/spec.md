## Purpose

Lets viewers pick a lighter or richer 3D basemap, because the photorealistic mesh can render slowly, especially with the snow effect.

## Requirements

### Requirement: 3D basemap selector
The 3D view SHALL show a basemap selector offering "Photorealistic", "Streets 3D" and "Flat". "Photorealistic" SHALL be offered only when the photorealistic mesh is configured, and "Streets 3D" only when an ArcGIS API key is configured. "Flat" SHALL be offered only when no ArcGIS API key is configured (as the fallback). The selector SHALL NOT appear in the 2D view.

#### Scenario: Mesh and key configured
- **WHEN** the 3D view is shown with the photorealistic mesh and an ArcGIS API key configured
- **THEN** the selector offers Photorealistic and Streets 3D

#### Scenario: Mesh without key
- **WHEN** the mesh is configured but no ArcGIS API key is
- **THEN** the selector offers Photorealistic and Flat

#### Scenario: Anonymous deployment
- **WHEN** neither the mesh nor an ArcGIS API key is configured
- **THEN** only Flat is available and the selector is hidden

### Requirement: Selected basemap is applied in place
Choosing a basemap SHALL change what the 3D scene draws under the routes without reloading the page and without losing the sleigh, routes, camera position, follow state or night selection.

#### Scenario: Switching to Flat
- **WHEN** the viewer chooses Flat while the photorealistic mesh is showing
- **THEN** the mesh stops being drawn, OSM tiles show on flat ground, and routes and the sleigh remain visible in the same camera position

#### Scenario: Switching back
- **WHEN** the viewer chooses Photorealistic again
- **THEN** the mesh is drawn again and the OSM 3D buildings are not drawn through it

### Requirement: Default and persistence
The default selection SHALL be the best option available for the configuration (Photorealistic, then Streets 3D, then Flat). The choice SHALL persist across switches between 2D and 3D within a visit.

#### Scenario: Default with mesh configured
- **WHEN** the 3D view first opens with the mesh configured
- **THEN** Photorealistic is selected

#### Scenario: Choice survives view switch
- **WHEN** the viewer chooses Flat, switches to 2D and back to 3D
- **THEN** Flat is still selected
