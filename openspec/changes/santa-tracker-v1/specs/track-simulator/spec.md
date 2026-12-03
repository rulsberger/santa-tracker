## ADDED Requirements

### Requirement: Generate a realistic drive over a route
The simulator SHALL produce timestamped GPS fixes for a vehicle driving a route end to end, with configurable speed, fix interval, GPS noise and accuracy, and a seed so every scenario is reproducible.

#### Scenario: Reproducible
- **WHEN** the same route, options and seed are used twice
- **THEN** the produced fixes are identical

### Requirement: Stop-and-go
The simulator SHALL support dwells: the vehicle stays at a chainage for a set time while fixes continue.

#### Scenario: Dwell at a house
- **WHEN** a 15 minute dwell is configured at a chainage
- **THEN** fixes continue during the dwell without progress along the route

### Requirement: GPS dropouts
The simulator SHALL support outages that either drop fixes or deliver them later as a backlog burst, with the original fix times kept and a separate arrival time.

#### Scenario: Backlog burst
- **WHEN** an outage is configured with burst delivery
- **THEN** the missed fixes arrive together at the end of the outage and keep their original timestamps

### Requirement: Mid-route detour
The simulator SHALL support a detour where the vehicle leaves the route sideways between two chainages and rejoins.

#### Scenario: Detour
- **WHEN** a detour of 150 m offset is configured
- **THEN** fixes in that span are offset from the route by up to 150 m and the vehicle rejoins afterwards

### Requirement: Ground truth
Each simulated fix SHALL carry the true chainage of the vehicle so tests can measure snapping error.

#### Scenario: Error measurement
- **WHEN** a test compares the engine position to the ground truth
- **THEN** the truth value is available on every fix
