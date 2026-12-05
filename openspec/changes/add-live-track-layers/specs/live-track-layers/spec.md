## Purpose

Shows the recorded track and last known position of Santa's vehicle from an ArcGIS Track Viewer service in live mode,
in both the 2D map and the 3D scene, without affecting the schedule view or requiring the service to be configured.

## ADDED Requirements

### Requirement: Track service is configured per environment
The app SHALL read an optional track service URL from its environment configuration. When no URL is configured the app
SHALL work exactly as it does without track layers and SHALL NOT make any request to a track service.

#### Scenario: No URL configured
- **WHEN** the app loads with no track service URL in its configuration
- **THEN** no track layers are created
- **AND** no requests are made to a track service

#### Scenario: URL configured
- **WHEN** the app loads with a track service URL
- **THEN** a Track Lines layer and a Last Known Locations layer are added to both the 2D map and the 3D scene

### Requirement: Track layers show only in live mode
The Track Lines and Last Known Locations layers SHALL be visible only while live mode is on, and SHALL be hidden in
schedule mode.

#### Scenario: Schedule mode
- **WHEN** live mode is off
- **THEN** neither track layer is visible

#### Scenario: Live mode
- **WHEN** the user turns live mode on
- **THEN** both track layers become visible without rebuilding the map or scene

### Requirement: Track data stays current
While visible, the track layers SHALL refresh from the service at least every 15 seconds so the last known position
and recorded track follow the vehicle.

#### Scenario: New position published
- **WHEN** the service publishes a new last known location while live mode is on
- **THEN** the map shows the updated position within one refresh interval

### Requirement: Track service failures do not break the app
If the track service is unreachable or returns an error, the app SHALL keep working with the rest of the map and
schedule data unaffected.

#### Scenario: Service unavailable
- **WHEN** the track service request fails
- **THEN** the map, route layers and address search continue to work
