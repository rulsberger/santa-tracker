## MODIFIED Requirements

### Requirement: Popup shows street, neighborhood and date
For addresses on or near a route the app SHALL open a popup showing the street, the neighborhood (North End or South End), the date and an arrival window for the closest point on the route (for example "Plan to be outside between 5:40 and 6:10 PM PT"), and a "How is this estimated?" control that opens the explainer dialog without closing the popup. The matched route chainage SHALL be kept with the result so the same estimate pins a row in the upcoming-streets list. While the estimate is unavailable the popup SHALL fall back to "Santa will pass on <weekday, month day> after 5:30 pm!".

#### Scenario: On-route result
- **WHEN** the user selects an on-route address on the North End
- **THEN** the popup shows the street, "North End", "Wednesday, Dec 16", the arrival window and the explainer control

#### Scenario: Estimate unavailable
- **WHEN** the estimate cannot be computed
- **THEN** the popup shows "Santa will pass on Wednesday, Dec 16 after 5:30 pm!"

#### Scenario: Explainer from popup
- **WHEN** the user activates "How is this estimated?"
- **THEN** the explainer dialog opens and the popup stays open
