## Purpose
Show the current weather in Fircrest in the header and map it to a scene effect so the app reflects what residents see outside.

## ADDED Requirements

### Requirement: Current weather lookup
The app SHALL fetch the current conditions for Fircrest from the National Weather Service API, refresh them periodically, and fall back silently when the request fails.

#### Scenario: Successful lookup
- **WHEN** the app loads
- **THEN** it retrieves the temperature and a short condition for Fircrest

#### Scenario: Lookup fails
- **WHEN** the weather request fails or times out
- **THEN** the weather widget is hidden and the scene uses its default effect without showing an error

### Requirement: Header weather widget
The header SHALL show the current temperature and condition as a compact widget with an accessible label, and SHALL contain the control that toggles snow.

#### Scenario: Widget shown
- **WHEN** weather data is available
- **THEN** the header shows the temperature and condition

### Requirement: Condition to effect mapping
Weather conditions SHALL map to a scene effect: snow conditions to snowy, rain and cloud conditions to cloudy, otherwise sunny. Live mode overrides the mapping with snowy.

#### Scenario: Cloudy day
- **WHEN** the condition is overcast and live mode is off
- **THEN** the effect is cloudy

#### Scenario: Live override
- **WHEN** live mode is on
- **THEN** the effect is snowy regardless of the condition
