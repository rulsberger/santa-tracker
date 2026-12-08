## Purpose

Explains in plain language how arrival times are estimated and how to use the app, shown at the right moments so residents read it and know what to expect on the day.

## ADDED Requirements

### Requirement: Explainer dialog content
The app SHALL provide a dialog titled for how Santa's times are estimated, containing: what the 30-minute window means, whether the position is estimated from the schedule or measured, why the window starts early, that times are Pacific, and a short ordered how-to (search your address, read your night and window, return on the day, switch 2D and 3D, choose a night). Numeric values in the text (assumed speed, window width, start time) SHALL come from the same constants the estimates use.

#### Scenario: Contents
- **WHEN** the dialog is opened
- **THEN** it shows the window explanation, the estimation method for the current phase and the how-to steps

#### Scenario: Values stay in sync
- **WHEN** the assumed speed or window width constant changes
- **THEN** the dialog text reflects the new value without editing copy

### Requirement: Copy varies by phase
The dialog text SHALL vary by event phase and position source: before the event it SHALL describe the schedule and address lookup and SHALL NOT mention live tracking; on the day before the start it SHALL say the page updates by itself when Santa starts; while the position is estimated it SHALL say so; while real fixes are in use it SHALL describe real-time tracking and the narrowing window; after the event it SHALL be a closing message.

#### Scenario: Before the event
- **WHEN** the dialog opens before the go-live flag is set
- **THEN** it does not mention live tracking

#### Scenario: Estimated position
- **WHEN** the sleigh position is estimated from the clock
- **THEN** the text says the position is an estimate

### Requirement: Opens on first visit per phase and version
The dialog SHALL open automatically once per visitor for each combination of phase and content version, remembered in the browser, and SHALL NOT open automatically after the event has ended. It SHALL be reachable at any time from a "How is this estimated?" control in the address popup, the upcoming-streets list and the header.

#### Scenario: First visit
- **WHEN** a visitor loads the app for the first time
- **THEN** the dialog opens

#### Scenario: Same phase again
- **WHEN** the visitor returns in the same phase and version
- **THEN** the dialog does not open automatically

#### Scenario: Phase changes
- **WHEN** the visitor returns after the phase changed to live
- **THEN** the dialog opens once with the live text

### Requirement: Dismissible and accessible
The dialog SHALL close with a "Got it" button, the Escape key or a tap outside it, SHALL return focus to the element that opened it, and SHALL fit a phone screen. Opening it from the address popup SHALL NOT close the popup.

#### Scenario: Escape
- **WHEN** the dialog is open and Escape is pressed
- **THEN** it closes and focus returns to its opener

### Requirement: Suppressible for tests and previews
The automatic opening SHALL be suppressible through a stored flag or URL parameter so automated tests and embedded previews are not blocked.

#### Scenario: Suppressed
- **WHEN** the suppression flag is set
- **THEN** the dialog does not open automatically but can still be opened manually
