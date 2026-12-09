## Why

The app deploys by hand to the Esri labsdev S3 bucket because the template's CI deploy workflows need an AWS OIDC role that does not trust this personal repo (see PR #44/#45). Netlify builds and hosts the site itself, with no AWS trust and no self-hosted runners, so deploys become automatic on push and every PR gets a preview.

## What Changes

- Add `netlify.toml` (build command, publish dir `dist`, Node version, SPA fallback, cache headers for hashed assets).
- Map-service keys (`VITE_ARCGIS_API_KEY`, `VITE_GOOGLE_TILES_API_KEY`, `VITE_GOOGLE_TILES_ENABLED`) come from Netlify environment variables.
- Deliver the licensed, git-ignored `santa.glb` to the deployed site without committing it; the app keeps falling back to the cone when it is missing.
- Remove the four AWS/S3 deploy workflows and the README deploy section; document the Netlify setup instead. CI (`ci.yml`) stays.
- **BREAKING**: labsdev S3 deploys via GitHub Actions go away (they never ran successfully on this repo).

## Capabilities

### New Capabilities

- `netlify-deployment`: how the site is built and hosted on Netlify (build config, environment variables, model delivery, previews, key restrictions).

### Modified Capabilities

<!-- None: runtime behavior is unchanged. -->

## Impact

- New: `netlify.toml`, possibly a build-time model fetch script.
- Removed: `.github/workflows/deploy-*.yml`, `manual-deploy-*.yml`.
- Docs: `README.md` deploy section, `.github/copilot-instructions.md` if conventions change.
- External: a Netlify site, its environment variables, and referrer restrictions on the ArcGIS and Google keys for the Netlify domain.
