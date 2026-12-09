## ADDED Requirements

### Requirement: Framing respects overlays
The initial view, and the view after choosing "Fircrest" again, SHALL fit the selected routes inside the part of the stage that is not covered by the search box, the night and view chips, the garland, the footer trees and the bottom sheet. No part of the fitted routes or their date labels SHALL be hidden behind those overlays on a 390px-wide phone or on desktop.

#### Scenario: Phone launch
- **WHEN** the app opens on a 390 by 844 phone with the panel at its default height
- **THEN** both routes and both date labels are fully visible between the chips and the panel

#### Scenario: Home again
- **WHEN** the user taps "Fircrest" in the night switcher
- **THEN** the view re-frames to the same overlay-free fit

#### Scenario: Panel resized
- **WHEN** the panel snaps to a different height
- **THEN** the next fit uses the new uncovered area
