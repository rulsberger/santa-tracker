## Purpose

Lets the organizer reveal the live experience on the day of the event, without redeploying, while keeping it hidden from the public beforehand.

## ADDED Requirements

### Requirement: Go-live flag file
The app SHALL read a small static JSON file named `live.json` served next to the app. It SHALL contain a boolean `live` and MAY contain `startedAt` (an ISO time), `paceMph`, `paused` and `positionM`. Until `live` is true the app SHALL behave as if live mode were off.

#### Scenario: Flag off
- **WHEN** `live.json` contains `{ "live": false }`
- **THEN** the app shows the schedule experience only

#### Scenario: Flag on
- **WHEN** `live.json` contains `{ "live": true }`
- **THEN** the app enters the live experience

### Requirement: Fails closed
A missing file, a non-success response, a network error or invalid JSON SHALL be treated as not live. A previously live app that cannot reach the file SHALL keep its current state until the file is read successfully.

#### Scenario: Missing file
- **WHEN** `live.json` returns 404
- **THEN** the app stays in the schedule experience

#### Scenario: Transient error while live
- **WHEN** one poll fails after the flag was true
- **THEN** the app stays live

### Requirement: Polled while open
The app SHALL re-read the file about once a minute with random spread, SHALL slow down while the tab is hidden, and SHALL enter or leave live mode for already-open pages without a reload. The file SHALL be requested so that a stale cached copy is not used.

#### Scenario: Flip while open
- **WHEN** the flag changes to true while a page is open
- **THEN** that page enters live mode within about two minutes without reloading

### Requirement: No secrets in the flag
The flag file and the dialog copy SHALL contain no credentials or position-service addresses, and SHALL NOT mention live tracking before the flag is on.

#### Scenario: Contents
- **WHEN** the file is inspected
- **THEN** it contains only the documented fields
