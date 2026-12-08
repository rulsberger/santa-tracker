## Purpose

Shows residents which streets Santa will travel next and roughly when, by turning the digitized route segments into a short, readable list of street runs.

## ADDED Requirements

### Requirement: Street runs derive from route segments
The app SHALL derive an ordered list of street runs for each night from that night's route segments, merging consecutive segments that share a street name into one run with a start and end distance along the route. A street visited again later in the route SHALL form a separate run. A run shorter than 100 m SHALL be merged into the preceding run, or into the following run when it is the first.

#### Scenario: Consecutive segments merge
- **WHEN** ten consecutive segments are all named "Electron Way"
- **THEN** one "Electron Way" run covers their combined distance range

#### Scenario: Street visited twice
- **WHEN** a street appears in two separate stretches of the route
- **THEN** two runs exist for it, in route order

#### Scenario: Short run folded
- **WHEN** a run is shorter than 100 m
- **THEN** it does not appear as its own row

### Requirement: Windowed upcoming-streets list
The info panel SHALL show an upcoming-streets list for the active night with the current street, the next five runs and, above them, at most the one most recently passed run. A "Show full route" control SHALL expand the list to every run and collapse it again. Each row SHALL show a status (passed, current or upcoming), the street name and an arrival estimate, and SHALL be readable without color alone.

#### Scenario: Default window
- **WHEN** Santa is on the third run of a night
- **THEN** the list shows the second run as passed, the third as current and the next five as upcoming

#### Scenario: Expand
- **WHEN** the viewer activates "Show full route"
- **THEN** every run for the night is listed in route order

#### Scenario: End of route
- **WHEN** fewer than five runs remain
- **THEN** only the remaining runs are listed

### Requirement: List before and after live data
Before the night starts, the list SHALL show the first runs with estimated clock times and no current row. After the night ends, the list SHALL NOT be shown.

#### Scenario: Before start
- **WHEN** the active night has not started
- **THEN** the list shows the first runs with estimated arrival windows and no current row

#### Scenario: After the last night
- **WHEN** every night has ended
- **THEN** no upcoming-streets list is shown

### Requirement: Estimates pause when the signal is unreliable
While the tracker state is signal-lost or detour, the list SHALL replace arrival estimates with a short "waiting for Santa's signal" or "back on the route soon" message and SHALL NOT show stale numbers.

#### Scenario: Signal lost
- **WHEN** the tracker reports signal-lost
- **THEN** rows show no arrival estimates and a signal message is shown
