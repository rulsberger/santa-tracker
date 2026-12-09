## ADDED Requirements

### Requirement: Netlify build configuration

The repository SHALL contain a `netlify.toml` that builds the app with `npm run build`, publishes `dist`, and pins the Node version to the one in `.nvmrc`.

#### Scenario: Push to main

- **WHEN** a commit lands on `main`
- **THEN** Netlify builds the app and publishes it to the production site without manual steps

#### Scenario: Pull request

- **WHEN** a pull request is opened or updated
- **THEN** Netlify publishes a deploy preview for it

### Requirement: Root and sub-path hosting

The built app SHALL work when served from the site root or any sub-path, using relative asset URLs.

#### Scenario: Served from the Netlify root

- **WHEN** the site is opened at its Netlify URL
- **THEN** all scripts, styles, `live.json` and `models/santa.glb` requests resolve under that origin

### Requirement: Keys come from environment variables

The map keys SHALL be read from Netlify environment variables at build time and SHALL NOT be committed. Without them the build SHALL still succeed and fall back to OSM and flat ground.

#### Scenario: Keys set

- **WHEN** `VITE_ARCGIS_API_KEY` is set for the build
- **THEN** the deployed app loads the keyed web map and 3D basemaps

#### Scenario: Keys missing

- **WHEN** no keys are set
- **THEN** the build passes and the deployed app uses the anonymous OSM fallback

### Requirement: Licensed model is not committed

`santa.glb` SHALL stay out of git. The deploy SHALL provide it at `models/santa.glb` when a download source is configured, and SHALL otherwise skip it so the app shows the sleigh cone.

#### Scenario: Model source configured

- **WHEN** the build has the model source variable set
- **THEN** `dist/models/santa.glb` exists after the build and the animated Santa loads

#### Scenario: Model source missing

- **WHEN** the variable is not set
- **THEN** the build still succeeds, logs that the model was skipped, and live mode shows the cone

### Requirement: SPA fallback and caching

Hashed files under `assets/` SHALL be served with long-lived immutable caching, while `index.html` and `live.json` SHALL NOT be cached.

#### Scenario: Reload after a deploy

- **WHEN** a new deploy is published
- **THEN** returning visitors get the new `index.html` and `live.json`, and unchanged hashed assets stay cached
