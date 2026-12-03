## ADDED Requirements

### Requirement: Snap fixes to the route with continuity
The engine SHALL convert each GPS fix into a position along the route (chainage), preferring the leg of the route the vehicle is already on over any other nearby leg. Streets driven twice, loops, and out-and-back spurs MUST resolve to the correct pass.

#### Scenario: Repeated street
- **WHEN** the vehicle drives a street, completes other legs, then drives the same street again
- **THEN** the engine's position tracks the second pass, not the first

#### Scenario: Cul-de-sac out and back
- **WHEN** the vehicle drives to the end of a spur and returns along the same pavement
- **THEN** the return leg is treated as normal forward progress, not a reversal

### Requirement: Progress never regresses
The engine SHALL track the furthest confirmed progress along the route and MUST never decrease it. Small backward movements (GPS jitter, up to the larger of 15 m and the fix accuracy) MUST be ignored. A genuine reversal requires three consecutive confirming fixes before the current position moves back, and furthest progress still does not decrease.

#### Scenario: Jitter
- **WHEN** a fix lands 10 m behind the current position
- **THEN** the current position and furthest progress are unchanged

### Requirement: Ignore poor and stale input
The engine SHALL ignore fixes that are older than or equal to the newest accepted fix. It SHALL use fixes with accuracy worse than 50 m only to show the signal is alive, not to move progress.

#### Scenario: Out-of-order fix
- **WHEN** a fix older than the newest accepted fix arrives
- **THEN** it is rejected and state is unchanged

### Requirement: Vehicle states
The engine SHALL report one of: not started, live, signal lost, detour, finished.
- Not started: no fix accepted yet.
- Live: newest fix is recent and the vehicle is on route.
- Signal lost: no fix for longer than 90 s. Position and progress freeze and recover automatically on the next fix.
- Detour: three or more consecutive fixes farther than max(35 m, 2.5 x accuracy) from the route. Progress freezes until the vehicle rejoins the route.
- Finished: furthest progress within 40 m of the route end for at least 60 s.

#### Scenario: Signal lost and recovery
- **WHEN** no fix arrives for 120 s, then a fix arrives
- **THEN** the state is signal lost, then live

#### Scenario: Detour and rejoin
- **WHEN** the vehicle leaves the route for several fixes and later rejoins further along
- **THEN** the state is detour while off route, progress does not advance during the detour, and the state returns to live after rejoining

### Requirement: Backlog catch-up
The engine SHALL use fix timestamps rather than arrival times, so a burst of delayed fixes after a dropout produces the same final progress as if they had arrived live.

#### Scenario: Dropout burst
- **WHEN** fixes missed during a dropout arrive together afterwards
- **THEN** final progress matches the no-dropout run within 30 m

### Requirement: Rolling pace with a floor
The engine SHALL expose a pace in metres per second computed from progress over the last 10 minutes (including stops) and MUST never report less than 0.4 m/s. It MUST NOT use instantaneous GPS speed.

#### Scenario: Vehicle stopped
- **WHEN** the vehicle is stationary for several minutes
- **THEN** progress does not advance and pace is at least 0.4 m/s

### Requirement: Per-address status
For a target location the system SHALL report one of: no pass (route never within 100 m), not yet (with remaining route distance), near (progress within 250 m before through 25 m after any pass), or passed (progress more than 25 m beyond the last pass). An address on a street the route passes more than once MUST stay "not yet" or "near" until the last pass is complete.

#### Scenario: Street driven twice
- **WHEN** progress is between the first and second pass of an address
- **THEN** the status is not yet, and it becomes passed only after the second pass

#### Scenario: Address off the route
- **WHEN** the address is farther than 100 m from every part of the route
- **THEN** the status is no pass and the distance to the nearest route is available

### Requirement: Deterministic replay
Feeding a night's recorded fixes in time order SHALL rebuild the same state as receiving them live.

#### Scenario: Late visitor
- **WHEN** a visitor opens the app mid-event and the night's fixes are replayed
- **THEN** traveled and upcoming route and address statuses match what a continuous watcher sees
