## Purpose
Show the current weather in Fircrest in the header and map it to a scene effect so the app reflects what residents see outside.

## Requirements

### Requirement: Current weather lookup
The app SHALL fetch the current conditions for Fircrest from the National Weather Service API, refresh them periodically, and fall back silently when the request fails.

#### Scenario: Successful lookup
- **WHEN** the app loads
- **THEN** it retrieves the temperature and a short condition for Fircrest

#### Scenario: Refresh
- **WHEN** 15 minutes pass
- **THEN** the weather is fetched again, and a failed refresh keeps the last good reading

#### Scenario: Lookup fails
- **WHEN** the weather request fails or times out
- **THEN** the weather reading is hidden and the scene uses its default effect without showing an error

### Requirement: Header weather widget
The header SHALL show the current temperature and condition as a compact reading with a condition icon and an accessible label, and SHALL always contain the Snow switch, whether or not weather has loaded.

#### Scenario: Widget shown
- **WHEN** weather data is available
- **THEN** the header shows the icon, temperature and condition

#### Scenario: No weather
- **WHEN** weather data is unavailable
- **THEN** the reading is hidden and the Snow switch remains

### Requirement: Condition to effect mapping
Weather conditions SHALL map to a scene effect: snow conditions to snowy, rain and cloud conditions to cloudy, otherwise sunny. Live mode overrides the mapping with snowy unless the user prefers reduced motion or has turned snow off.

#### Scenario: Cloudy day
- **WHEN** the condition is overcast and live mode is off
- **THEN** the effect is cloudy

#### Scenario: Live override
- **WHEN** live mode is on
- **THEN** the effect is snowy regardless of the condition
