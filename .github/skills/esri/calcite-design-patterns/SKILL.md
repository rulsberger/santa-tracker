---
description: Reference and working guidance for applying Calcite Design System foundations (colors/theming, typography, spacing, elevation, iconography, layout) consistently across this project. Use when building or restyling any UI surface with Calcite components, choosing design tokens, theming dark/light mode, or deciding when to use a Calcite pattern vs. custom CSS.
name: calcite-design-patterns
---

# Calcite Design System — Foundations Reference

This project builds its UI primarily with the **Calcite Design System** (`@esri/calcite-components`, used as web components, not React wrappers) alongside the **ArcGIS Maps SDK**. Esri design principles say: prefer an existing Calcite pattern/component over bespoke markup or CSS wherever one exists; reserve fully custom UI for interactions Calcite genuinely doesn't cover (e.g. this project's chat interface).

Before implementing a new UI surface, theme change, or layout, consult the relevant official foundations page(s) below. These pages are JS-rendered (fetch tools relying on plain HTML won't return content) — use a browser tool (`chrome-devtools-*` / `playwright-*`) to navigate and read them when you need specifics beyond what's captured in this skill.

## Foundations pages

- **Colors & theming**: https://developers.arcgis.com/calcite-design-system/foundations/colors/
- **Typography**: https://developers.arcgis.com/calcite-design-system/foundations/typography/
- **Spacing**: https://developers.arcgis.com/calcite-design-system/foundations/spacing/
- **Elevation**: https://developers.arcgis.com/calcite-design-system/foundations/elevation/
- **Iconography**: https://developers.arcgis.com/calcite-design-system/foundations/iconography/
- **Layout**: https://developers.arcgis.com/calcite-design-system/foundations/layout/
- **Lists**: https://developers.arcgis.com/calcite-design-system/foundations/lists/
- **Design token usage** (how tokens are structured/consumed across color, spacing, shadow, etc.): https://developers.arcgis.com/calcite-design-system/foundations/tokens/usage/
- **Foundations index** (sidebar has the full/current list — check here if a page above 404s or a new foundation area is added): https://developers.arcgis.com/calcite-design-system/foundations/

## Working principles for this project

1. **Component-first**: Use Calcite components (`calcite-navigation`, `calcite-tabs`, `calcite-panel`, `calcite-button`, `calcite-input`, `calcite-action-bar`, etc.) and default ArcGIS Maps SDK UI widgets (`arcgis-zoom`, `arcgis-home`, etc.) before writing custom CSS/markup for the same interaction.
2. **Theme via tokens, not overrides per-component**: Define app color/typography tokens once (currently in `src/main.css`) mapped onto Calcite's own CSS custom properties (`--calcite-color-*`, `--calcite-font-*`, `--calcite-sans-family`, etc.) so every Calcite component re-themes automatically. Only introduce a new `--app-*` token when there's genuinely no Calcite equivalent (e.g. this project's teal AI/insights accent, `--app-color-secondary`).
3. **Spacing/elevation/shape**: Use Calcite's own spacing, elevation, and border-radius tokens for layout — don't import a separate spacing/shape system from a mockup or other design tool.
4. **Custom UI is the exception, not the default**: When a surface is intentionally custom (e.g. a floating chat panel), still use Calcite primitives for interactive controls inside it (buttons, inputs, loaders, icons) for accessibility/consistency, and reserve custom CSS for the container chrome/behavior that has no Calcite equivalent.

## Known gotcha: theme override specificity vs. load order

Calcite's own stylesheet (`@esri/calcite-components/dist/calcite/calcite.css`) defines its light/dark palette using selectors like `.calcite-mode-dark{ --calcite-color-background: ...; }`. If you override the same variables in your own app CSS using an equal-specificity selector (e.g. `:root` or a bare `.calcite-mode-dark`), **whichever stylesheet's `<style>` tag lands later in the DOM wins** — and in a component-driven app, Calcite's CSS is often imported deeper in the module graph than the app's top-level CSS, so it silently wins and your overrides appear to do nothing.

**Fix**: give your override selector strictly higher specificity than Calcite's own block, e.g.:

```css
/* Wins regardless of import/injection order because it's more specific
   than Calcite's own `.calcite-mode-dark { ... }` block. */
body.calcite-mode-dark {
  --calcite-color-brand: #8ed5ff;
  --calcite-color-background: #0b1326;
  /* ...etc. */
}
```

Verify any theme change by checking computed styles in a real browser (e.g. `getComputedStyle(document.body).backgroundColor`), not just by reading the CSS — a silently-losing override is easy to miss otherwise.

## When to update this skill

If a new Calcite foundations page becomes relevant to this project (e.g. motion/animation guidance, accessibility foundations), or if the project's token-mapping approach changes, update this file so it stays the single reference point for "how we theme/layout with Calcite" going forward.
