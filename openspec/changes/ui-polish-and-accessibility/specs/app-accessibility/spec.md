## Purpose

Sets the accessibility baseline for the app's own controls, so families using keyboards, screen readers, small touch screens or low vision can find a street and see when Santa comes.

## ADDED Requirements

### Requirement: Visible focus indicator
Every interactive control the app provides (buttons, chips, toggles, the panel handle, links) SHALL show a focus indicator when reached by keyboard. The indicator SHALL have a contrast ratio of at least 3:1 against every surface it can appear on (light panel, white chips, berry-green header and footer).

#### Scenario: Keyboard focus on a light surface
- **WHEN** a control on the light panel or a white chip receives keyboard focus
- **THEN** a focus indicator with at least 3:1 contrast against that surface is shown

#### Scenario: Keyboard focus on the panel handle
- **WHEN** the panel handle receives keyboard focus on a phone
- **THEN** it shows the same focus indicator as other controls

#### Scenario: Pointer use
- **WHEN** a control is activated with a mouse or touch
- **THEN** the keyboard focus indicator is not shown

### Requirement: Document language
The document SHALL declare its language as English so screen readers pronounce the content correctly.

#### Scenario: Language declared
- **WHEN** the page loads
- **THEN** the root element has `lang="en"`

### Requirement: Touch target size
Every control that can be tapped SHALL have a hit area of at least 44 by 44 CSS pixels on touch devices. The visible size of the compact night and view chips MAY stay smaller, provided the hit area is extended without overlapping neighboring controls' hit areas.

#### Scenario: Compact chips on a phone
- **WHEN** the night switcher and the 2D/3D toggle are shown on a phone
- **THEN** each option has a hit area of at least 44px in height and the options do not overlap each other

### Requirement: Scrollable panel affordance
When the "Where is Santa?" panel content scrolls, the scrollbar thumb SHALL be visible against the light panel background.

#### Scenario: Long panel content
- **WHEN** the panel content is taller than the panel
- **THEN** a scrollbar thumb with at least 3:1 contrast against the panel is shown
