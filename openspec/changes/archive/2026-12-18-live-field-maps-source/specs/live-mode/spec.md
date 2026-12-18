## MODIFIED Requirements

### Requirement: Live mode uses synthetic data only
The demo replay (`demo=live`) SHALL be driven only by the synthetic demo position source, and no request SHALL be made to a live position service. Live mode started by the go-live flag SHALL use the clock estimate, or measured fixes from the configured position layer when one is set. The demo replay multiplier SHALL default to 12 virtual seconds per real second and SHALL be set by the `speed` query parameter, where `speed=1` plays at real time.

#### Scenario: No real feed contacted
- **WHEN** live mode is on through `?demo=live`
- **THEN** positions come from the synthetic demo source and no position layer is queried

#### Scenario: Measured fixes
- **WHEN** live mode is on through the go-live flag and a position layer is configured
- **THEN** positions come from that layer

#### Scenario: Replay speed
- **WHEN** the app loads with `?demo=live&speed=1`
- **THEN** the demo replays at real time
