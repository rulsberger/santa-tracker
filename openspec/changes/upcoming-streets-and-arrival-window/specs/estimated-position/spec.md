## Purpose

Lets the sleigh appear and move before a real position feed exists, by estimating its place on the road from the clock, while being honest with viewers that it is an estimate.

## ADDED Requirements

### Requirement: Position from the clock
When the go-live flag is on and no real position source is available, the app SHALL place the sleigh on the active night's route at a distance equal to the assumed pace multiplied by the time since the night's start, stopping at the end of the route. The estimated position SHALL feed the same route-progress engine, markers, list and estimates as real fixes.

#### Scenario: Ten minutes in
- **WHEN** the flag is on, the night started 10 minutes ago and the pace is 12.5 mph
- **THEN** the sleigh is about 3.35 km along the route

#### Scenario: End of route
- **WHEN** the computed distance exceeds the route length
- **THEN** the sleigh stays at the route end

### Requirement: Labelled as an estimate
While the position is estimated, the app SHALL label the sleigh and the header as "Estimated position" and SHALL NOT show the LIVE status chip as if tracking were real.

#### Scenario: Label shown
- **WHEN** the position is estimated
- **THEN** an "Estimated position" label is visible

### Requirement: Manual corrections
The go-live flag MAY carry the actual start time and an assumed speed, and the estimate SHALL use them in place of the schedule start and 12.5 mph. A changed correction SHALL move the sleigh by gliding when the change is under 500 m and by jumping when larger.

#### Scenario: Late start
- **WHEN** the flag sets the actual start 11 minutes after the scheduled start
- **THEN** the estimate is computed from the later start

#### Scenario: Speed change
- **WHEN** the flag sets the speed to 11 mph
- **THEN** the sleigh's distance is recomputed at 11 mph and glides to its new place

### Requirement: Optional hold and anchor
The go-live flag MAY pause the estimate or anchor it at a given distance along the route; while paused the sleigh SHALL hold still, and an anchor SHALL replace the computed distance from that moment forward.

#### Scenario: Paused
- **WHEN** the flag sets the estimate paused
- **THEN** the sleigh stops moving until the flag clears

### Requirement: Real fixes take over
When a real position source becomes available, its fixes SHALL replace the estimated position and the "Estimated position" label SHALL be removed.

#### Scenario: Real feed arrives
- **WHEN** real fixes start arriving during an estimated run
- **THEN** the sleigh follows them and the estimate label disappears
