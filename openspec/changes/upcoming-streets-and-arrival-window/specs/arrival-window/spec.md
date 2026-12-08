## Purpose

Defines how the app estimates when Santa reaches a street or address and presents it as a forgiving 30-minute window, so residents know when to be outside without false precision.

## ADDED Requirements

### Requirement: Estimate from distance along the route
The estimated arrival at a point SHALL be computed from the distance along the route between Santa's position and that point, not from straight-line distance. Before the night starts the position is the route start at the night's start time and the pace is an assumed 12.5 mph. During the night the pace SHALL blend from the assumed pace toward the measured pace as measured data accumulates, and the estimate SHALL be anchored to the time of the newest position, not the current time.

#### Scenario: Assumed pace before the start
- **WHEN** the night has not started and a point is 1,000 m along the route
- **THEN** the estimate is the start time plus 1,000 m at 12.5 mph

#### Scenario: Along-route distance
- **WHEN** a street is 100 m away in a straight line but 900 m ahead along the route
- **THEN** the estimate uses 900 m

### Requirement: Thirty-minute window
An estimate SHALL be shown as a window 30 minutes wide that starts 10 minutes before and ends 20 minutes after the estimated time, with both ends rounded to the nearest 5 minutes. The window start SHALL NOT be earlier than the night's start time.

#### Scenario: Skew and rounding
- **WHEN** the estimated arrival is 5:52 PM
- **THEN** the window shows 5:40 to 6:10 PM

#### Scenario: Clamped to the start
- **WHEN** the estimated arrival is 5:35 PM and the night starts at 5:30 PM
- **THEN** the window starts at 5:30 PM

### Requirement: Window narrows only on measured data
While Santa's position is only estimated from the clock, the window SHALL stay 30 minutes wide. While positions come from real fixes, the width SHALL narrow as Santa approaches, to 20 minutes when within 30 minutes of arrival and to 10 minutes when within 10 minutes, keeping the same early-to-late proportion.

#### Scenario: Estimated position
- **WHEN** the position source is the clock estimate
- **THEN** every window is 30 minutes wide

#### Scenario: Close and measured
- **WHEN** real fixes are in use and Santa is within 10 minutes of a street
- **THEN** that street's window is 10 minutes wide

### Requirement: Wording follows the state
The estimate text SHALL be one of: a clock window while far away, a minutes-away range when within an hour, "due any time now" when the current time is inside the window and Santa is within 5 minutes, and "passed about N minutes ago" afterward. Times SHALL be shown in Pacific time with a "PT" label where the date or window is displayed.

#### Scenario: Far away
- **WHEN** Santa is more than an hour from a street
- **THEN** the text shows the clock window, for example "5:40 to 6:10 PM PT"

#### Scenario: Passed
- **WHEN** Santa passed a street 20 minutes ago
- **THEN** the text says Santa passed about 20 minutes ago

### Requirement: Estimates are suppressed without reliable position
While the tracker is signal-lost or off the route, estimates SHALL NOT be recomputed from stale data; the previous number SHALL be replaced by a status message.

#### Scenario: Signal lost
- **WHEN** the tracker reports signal-lost
- **THEN** no new window is shown and a status message is displayed
