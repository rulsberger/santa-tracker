## Purpose

Gives the app a single, testable model of when each night's parade starts and which phase the event is in, so countdowns, copy and estimates all agree on the same clock.

## ADDED Requirements

### Requirement: Nights have absolute start times
Each night SHALL have an absolute start time in the America/Los_Angeles time zone (Wednesday Dec 16 and Thursday Dec 17, 2026, 5:30 PM). Displayed dates and times SHALL be formatted from these values, so no separate display strings can disagree with them.

#### Scenario: Display date
- **WHEN** the North End night is shown
- **THEN** its date reads "Wednesday, Dec 16" and its start reads "5:30 PM PT"

### Requirement: Event phase from the clock
The app SHALL determine the active night and a phase from the current time: before (the next night has not started), live (a night has started and not ended), between (one night is over and another is upcoming) or after (every night is over). A night ends when its route is finished, or three hours after its start if no finish is reported.

#### Scenario: Before the first night
- **WHEN** the time is Dec 7 and the first night is Dec 16
- **THEN** the phase is before and the active night is the North End

#### Scenario: Between nights
- **WHEN** the North End night has ended and the South End has not started
- **THEN** the phase is between and the active night is the South End

#### Scenario: After the last night
- **WHEN** the South End night has ended
- **THEN** the phase is after and there is no active night

### Requirement: Countdown and clock
Before a night starts, the header SHALL show a countdown to its start, in days and hours when more than a day away, hours and minutes when within a day, and minutes and seconds in the final 10 minutes, with the start date and time in Pacific time. During a live phase it SHALL show the current Pacific time instead. Between nights it SHALL name the next night and its start.

#### Scenario: Far away
- **WHEN** the next start is 9 days and 18 hours away
- **THEN** the header shows a countdown in days and hours

#### Scenario: Final minutes
- **WHEN** the start is 4 minutes away
- **THEN** the countdown shows minutes and seconds and updates every second

#### Scenario: Start passed with no position
- **WHEN** the start time has passed but no position exists yet
- **THEN** the header says Santa is starting any moment and shows no stale countdown

### Requirement: Injectable clock
The app SHALL read the current time through a replaceable clock so that demo replay and tests can drive the countdown, phase and estimates deterministically.

#### Scenario: Demo replay
- **WHEN** the demo replay runs at a speed multiplier
- **THEN** the countdown, phase and estimates follow the replayed time

### Requirement: Viewed night versus active night
The night chosen in the night switcher SHALL control which routes and list are displayed and SHALL NOT change the countdown or the active night. When the viewed night is not the active night, the list SHALL show that night's scheduled start instead of live estimates.

#### Scenario: Viewing another night
- **WHEN** the viewer selects the South End during the North End's live night
- **THEN** the list shows the South End's start time and no live estimates
