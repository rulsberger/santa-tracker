## Purpose

Lets a resident search for their address and learn which neighborhood and night Santa visits them, using distance to the
nearest route rather than neighborhood polygons.

## ADDED Requirements

### Requirement: Address search is scoped to Fircrest
The app SHALL provide address search that suggests and resolves only addresses within the Fircrest area.

#### Scenario: Suggestions limited
- **WHEN** the user types an address
- **THEN** suggestions are limited to Fircrest

### Requirement: Result is matched to the nearest route
The app SHALL match a resolved address to the nearest point on either night's route and classify it by distance in
feet: on route (150 ft or less), nearby (over 150 ft up to 800 ft), or too far (over 800 ft). When both routes are
within range, the closer route SHALL be chosen; when they are within 50 ft of equal, both nights SHALL be shown.

#### Scenario: On route
- **WHEN** an address is 150 ft or less from a route
- **THEN** it is classified on route for that route's night

#### Scenario: Overlapping neighborhoods
- **WHEN** an address is in range of both routes and one is clearly closer
- **THEN** the closer route's night and neighborhood are reported

#### Scenario: Equidistant routes
- **WHEN** both routes are within 50 ft of equal distance
- **THEN** both nights are listed

### Requirement: Popup shows street, neighborhood and date
For addresses on or near a route the app SHALL open a popup showing the street, the neighborhood (North End or South
End), and "Santa will pass on <weekday, month day> after 5:30 pm!". The popup SHALL NOT show an ETA while live mode is
off.

#### Scenario: On-route result
- **WHEN** the user selects an on-route address on the North End
- **THEN** the popup shows the street, "North End", and "Santa will pass on Wednesday, Dec 16 after 5:30 pm!"

### Requirement: Nearby addresses show distance and connector
For nearby addresses the popup SHALL state the distance in feet (rounded to 10 ft) to the nearest route, and the map
SHALL draw a straight line from the address to that route point.

#### Scenario: Nearby result
- **WHEN** an address is 400 ft from the nearest route
- **THEN** the popup says Santa passes about 400 ft away with the date, and a line connects the address to the route

### Requirement: Addresses beyond range or outside Fircrest
For addresses more than 800 ft from any route inside Fircrest, the popup SHALL say Santa is not visiting that address
and show the distance, with the connector line. For addresses outside the Fircrest boundary it SHALL say Santa only
visits Fircrest and SHALL NOT show a distance.

#### Scenario: Too far inside Fircrest
- **WHEN** an address inside Fircrest is 1,000 ft from the nearest route
- **THEN** the popup says Santa isn't visiting this address and shows about 1,000 ft with a connector line

#### Scenario: Outside Fircrest
- **WHEN** a result lies outside the Fircrest boundary
- **THEN** the popup says Santa only visits Fircrest and shows no distance

### Requirement: Result can be cleared
Clearing the search SHALL close the popup and remove the result marker and connector line.

#### Scenario: Clear
- **WHEN** the user clears the search
- **THEN** the popup, marker and line are removed
