## Purpose

Turn a published sleigh-route map image into street-accurate, ordered route geometry that the tracker can consume, in a way that can be re-run and corrected each year.

## Requirements

### Requirement: Georeferenced input
The pipeline SHALL accept a route map image together with a control-point file pairing image pixels with WGS84 coordinates, and SHALL report the fit residual of the resulting transform.

#### Scenario: Control points fit well
- **WHEN** a control-point file with at least four points is supplied
- **THEN** the pipeline computes a pixel-to-coordinate transform and reports the per-point and RMS error in metres

#### Scenario: Too few or poor control points
- **WHEN** fewer than four control points are supplied, or the RMS error exceeds the configured threshold
- **THEN** the pipeline fails with a message naming the problem and produces no route

### Requirement: Street-snapped route
The pipeline SHALL produce a route whose vertices lie on street centerlines from the OpenStreetMap network, covering the traveled streets shown on the map.

#### Scenario: Route follows streets
- **WHEN** the pipeline completes for a night
- **THEN** every route vertex lies on a street edge and the route contains no straight jumps across blocks

### Requirement: Ordered continuous path
The pipeline SHALL output the route as a single ordered path from the marked start to the marked end, respecting one-way travel arrows where an override supplies them.

#### Scenario: Single path
- **WHEN** the pipeline completes for a night
- **THEN** the output is one continuous sequence of coordinates beginning at the start location and ending at the end location

#### Scenario: Disconnected pieces
- **WHEN** extracted route pieces cannot be joined along the street network
- **THEN** the pipeline lists the gaps in the report instead of inventing connections

### Requirement: Review outputs
The pipeline SHALL emit an overlay image of the route on the source map and a report listing route length, streets traversed, unmatched route pixels and detected gaps.

#### Scenario: Human review
- **WHEN** the pipeline completes
- **THEN** an overlay image and a report are written next to the route output

### Requirement: Manual overrides
The pipeline SHALL read an optional per-night override file to force waypoints, exclude street segments and set travel direction, and SHALL apply it identically on every run.

#### Scenario: Correction is repeatable
- **WHEN** the same inputs and override file are run twice
- **THEN** the outputs are identical

### Requirement: Tracker-ready export
The pipeline SHALL export each night as GeoJSON and as a TypeScript module exposing an array of longitude/latitude pairs usable to construct a tracker route.

#### Scenario: Exported route loads
- **WHEN** the TypeScript export is passed to the tracker's route constructor
- **THEN** a route with a positive length is created

### Requirement: Source attribution
Generated data SHALL record its source image URL, OpenStreetMap attribution and generation date.

#### Scenario: Provenance present
- **WHEN** a route is exported
- **THEN** the GeoJSON properties and the TypeScript header include the source URL, OSM attribution and date

### Requirement: Progress segments
The pipeline SHALL split each route into progress segments at intersections, subdividing blocks longer than a configurable maximum, each with a stable id and a chainage range along the route.

#### Scenario: Segments cover the route
- **WHEN** a night is digitized
- **THEN** its segments are contiguous from chainage 0 to the route length
