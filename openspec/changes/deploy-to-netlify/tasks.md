## 1. Netlify configuration

- [x] 1.1 Add `netlify.toml` (build command, `dist` publish dir, Node version from `.nvmrc`, cache headers, SPA fallback)
- [ ] 1.2 Confirm the build works from a site-root path (`npm run build && npm run serve`)

## 2. Model delivery

- [x] 2.1 Decide where `santa.glb` is hosted for `SANTA_MODEL_URL`
- [x] 2.2 Add `scripts/fetch-santa-model.mjs` (download to `dist/models/santa.glb`, skip with a log line when unset) and wire it into the Netlify build command
- [x] 2.3 Add a unit test for the skip and download paths

## 3. Netlify site setup (manual)

- [ ] 3.1 Create the site from the GitHub repo
- [ ] 3.2 Set `VITE_ARCGIS_API_KEY`, `VITE_GOOGLE_TILES_API_KEY`, `VITE_GOOGLE_TILES_ENABLED`, `SANTA_MODEL_URL`
- [ ] 3.3 Add the Netlify production and preview domains to the key referrer restrictions

## 4. Cleanup and docs

- [x] 4.1 Remove `deploy-push-to-dev.yml`, `manual-deploy-dev.yml`, `deploy-on-tag-to-prod.yml`, `manual-deploy-prod.yml`
- [x] 4.2 Replace the README deploy section with the Netlify setup; update `.github/copilot-instructions.md` if needed
- [ ] 4.3 Verify the deployed site: keyed 3D basemaps, `models/santa.glb` 200 (or cone fallback), no console errors
