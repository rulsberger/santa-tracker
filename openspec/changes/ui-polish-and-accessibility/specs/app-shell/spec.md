## Purpose

Defines the festive frame around the map (header, badge slot, garland, footer, trees) so it stays playful and tidy, does not hide required map credits, and does not imply that the app is an official city or police product.

## ADDED Requirements

### Requirement: Header badge slot
The header SHALL show a circular badge slot before the title. Until the Fircrest Police Department has approved use of its badge, the slot SHALL show a neutral festive icon and SHALL NOT show any police or city badge, logo or mascot. After approval, the slot SHALL show the supplied artwork unaltered (no recoloring, cropping or effects), without any garland, lights or other decoration over it.

#### Scenario: No approval yet
- **WHEN** the app loads and no approved badge asset is configured
- **THEN** the slot shows the neutral icon and no badge image is requested

#### Scenario: Approved badge
- **WHEN** an approved badge asset is configured
- **THEN** the slot shows that image unaltered and with an accessible text alternative

### Requirement: Attribution is never covered
The map attribution (data and basemap credits) SHALL be fully visible and readable in both the 2D map and the 3D scene, in every sheet state, on desktop and phone. The footer trees, garland and any other decoration SHALL NOT overlap it.

#### Scenario: Trees over the map bottom
- **WHEN** the footer trees are shown over the lower edge of the stage
- **THEN** the attribution is displayed above or clear of the trees, with none of its text hidden

#### Scenario: Phone with the sheet collapsed
- **WHEN** the panel is collapsed to its tab on a phone
- **THEN** the attribution is still fully visible

### Requirement: Compact live header on phones
On narrow screens (up to 600px wide) in live mode, the header SHALL keep the LIVE status chip on the same row as the title and SHALL hide the subtitle. Outside live mode the subtitle remains shown.

#### Scenario: Live on a phone
- **WHEN** live mode is on and the screen is 600px wide or narrower
- **THEN** the title and the LIVE chip share a row and the subtitle is not shown

#### Scenario: Schedule on a phone
- **WHEN** live mode is off on a narrow screen
- **THEN** the subtitle is shown
