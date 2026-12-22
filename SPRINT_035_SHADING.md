# Sprint 3.5b — Barrel shading proof
Engine 0.3.5-alpha.2 · template version 4 for barrel and whiskey only.

## User benchmark
Seed 18472, copperplate, camera azimuth −105°, camera elevation 25°, bulge .18, light azimuth −110°, density 1.85, weight .95, 256 px. Reported light elevations: 30° and 57°. The lab benchmark button loads the 30° case. Change elevation to 57° or select v3 for direct comparison without altering other recipe fields.

## Changes
- Stable, independently seeded surface-coordinate grain, seams, and crosshatch. Primary strokes reach both ends of the wood; no light-dependent RNG branching.
- Ink ribbons vary continuously with illumination and tapered details; projected spacing limits prevent congested edges from becoming featureless black.
- Axial components in surface normals reflect the barrel's bulge. Cap lighting uses its plane normal. Hoops use separate fine ink marks rather than unconditional paper-colored knockout strokes.
- Same underlying solid and wireframe as v3. Default v4 applies only to barrel and whiskey; all other recipes retain their prior defaults.
- 23 local tests passed; 48 exact legacy command hash checks (24 v1, 10 v2, 14 v3). Tests cover the stable mark field, normal/tone continuity, unchanged wireframes, and reported settings.

## Evidence
[Comparison sheet](benchmarks/barrel-shading.webp): v3 above, v4 below, light elevations 15°, 30°, 57°, 75°. Generated with the optional SVG diagnostic adapter, not runtime artwork. Chromium test samples 35 interior 5×5 pixel windows at each elevation to detect completely unmarked windows and transparent holes on the upper wood strip. This narrow regression is not a universal image quality metric. CI result tracked in Actions.

## Remaining
Smooth optical shading and coherent ink lines are improved, but v4 is still an art proof: wood knots, varied material textures, richer iron specularity, cast shadows, and broad catalog validation remain outstanding. Light controls retain existing screen-relative semantics so comparisons with v3 are meaningful. No game files changed. Sprint 3.6 is still gated on reference-specimen review.
