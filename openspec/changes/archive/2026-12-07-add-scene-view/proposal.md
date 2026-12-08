## Why

Santa as a dot on a flat map is fine, but a 3D view of the sleigh moving through the neighborhood is the memorable, shareable part of the demo, and it showcases the ArcGIS Maps SDK scene capabilities. Families can pick whichever view suits them; the 2D map stays the default because it is lighter on phones and cell data.

## What Changes

- Add a 2D / 3D toggle that switches between the existing map and a scene view of the same data.
- Both views draw the same content: Fircrest boundary, both nights' routes with date labels, stops, traveled and upcoming route, and the sleigh.
- In 3D the sleigh is a 3D object (placeholder cone or box now, glTF model later) oriented along the direction of travel.
- Share one set of data builders and the tracker store so the two views cannot drift apart.
- No ArcGIS credentials or metered services: the scene uses the OSM tiles draped on a flat ground, with no elevation service, no 3D buildings from Esri.

## Out of scope

- Real terrain, Esri 3D buildings or any content that needs an API key (see design for the upgrade path).
- A final Santa model (waiting on the asset).
- Historical playback.
