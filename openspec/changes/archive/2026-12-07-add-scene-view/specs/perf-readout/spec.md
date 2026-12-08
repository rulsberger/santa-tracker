## Purpose

Gives developers a quick frame-rate and memory readout for measuring 3D scene changes, without affecting production.

## ADDED Requirements

### Requirement: Dev-only performance readout
When running the dev server and the URL has the `perf` query parameter, the 3D view SHALL show a small overlay with the frames per second, the SceneView `performanceInfo` quality and its used and total memory, refreshed once a second. The overlay SHALL NOT take pointer events. It SHALL NOT be available in production builds regardless of the URL.

#### Scenario: Requested in development
- **WHEN** the dev server is opened with `?perf` and the 3D view is ready
- **THEN** an overlay shows fps, quality and memory

#### Scenario: Production build
- **WHEN** a production build is opened with `?perf`
- **THEN** no overlay is shown

#### Scenario: Leaving 3D
- **WHEN** the 3D view is torn down
- **THEN** the overlay and its animation loop are removed
