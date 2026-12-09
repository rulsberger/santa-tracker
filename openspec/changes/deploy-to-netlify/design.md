## Context

- `vite.config.js` already sets `base: './'`, so the build is path-independent and needs no base change for Netlify.
- The labsdev S3 workflows cannot assume the `geoxc-gitaction` role from this repo, so deploys are manual (`aws s3 sync`).
- `VITE_*` keys are embedded in the public bundle. `npm run build` does not read `.env.development.local`, so Netlify must supply them.
- `public/models/santa.glb` is licensed and git-ignored, so it is absent from any CI or Netlify checkout.

## Goals / Non-Goals

**Goals:** automatic production deploys and PR previews; no secrets or licensed assets in git; identical runtime behavior.

**Non-Goals:** a prod/staging split, custom domain setup, changing app code.

## Decisions

1. **Netlify Git integration, not GitHub Actions.** Netlify builds on its own infrastructure, which removes the runner and AWS-trust problems. `netlify.toml` holds build settings so they are versioned.
2. **Model delivery via a build-time download.** A small Node script (`scripts/fetch-santa-model.mjs`, run as part of the Netlify build command) downloads `SANTA_MODEL_URL` into `dist/models/santa.glb` and exits 0 with a log line when the variable is unset. Alternatives rejected: committing the file (license), Git LFS (still in the repo), and a runtime fetch from another origin (CORS and a changed `MODEL_URL`).
3. **Cache headers in `netlify.toml`.** `/assets/*` immutable for a year; `/index.html` and `/live.json` `no-cache`.
4. **Keys restricted by referrer.** They are public in the bundle, so the Netlify production and `*--<site>.netlify.app` preview domains are added to the ArcGIS and Google key referrer lists.
5. **Remove the S3 workflows** rather than leaving dormant, failing automation. `ci.yml` remains the PR check.

## Risks / Trade-offs

- Preview deploys expose the keys in their bundles, so referrer rules must cover preview domains.
- Where to host the model privately is undecided (see Open Questions); until then Netlify deploys show the cone.

## Open Questions

- Where is the model hosted for `SANTA_MODEL_URL` (private S3 presigned URL, a private release asset, other)?
- Is a custom domain needed?
