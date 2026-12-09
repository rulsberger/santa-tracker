## Purpose

Prevents users from seeing a half-drawn map or scene on first load by showing a loader until the app is fully ready, and, in live mode, until Santa is ready to travel.

## ADDED Requirements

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

### Requirement: Wait is bounded
The system SHALL reveal the view after at most about 10 seconds even if readiness is not reached.

#### Scenario: Timeout
- **WHEN** 10 seconds pass without full readiness
- **THEN** the loader fades out and the app is usable

### Requirement: View switches unchanged
The loader SHALL apply only to the first load; switching between 2D and 3D SHALL keep the existing pill and cross-fade behavior.

#### Scenario: Switching views
- **WHEN** the user toggles 2D/3D after first load
- **THEN** the full-stage loader does not appear
