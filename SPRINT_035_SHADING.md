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
[Comparison sheet](benchmarks/barrel-shading.webp): v3 above, v4 below, light elevations 15°, 30°, 57°, 75°. Generated with the optional SVG diagnostic adapter, not runtime artwork. Chromium test samples 35 interior 5×5 pixel windows at each elevation to detect completely unmarked windows and transparent holes on the upper wood strip. This narrow regression is not a universal image quality metric. [Chromium CI run 51185395802](https://github.com/P4intsplatter/Engraving-Engine/actions/runs/51185395802) passed all 23 unit tests, the targeted coverage test, the lab interaction checks, and 60 commodity raster checks.

## Remaining
Smooth optical shading and coherent ink lines are improved, but v4 is still an art proof: wood knots, varied material textures, richer iron specularity, cast shadows, and broad catalog validation remain outstanding. Light controls retain existing screen-relative semantics so comparisons with v3 are meaningful. No game files changed. Sprint 3.6 is still gated on reference-specimen review.

## Measured Chromium coverage

| Version | Light elevation | Completely blank windows | Minimum ink pixels in any window | Cold render |
|---|---:|---:|---:|---:|
| 3 | 15° | 0 | 23/25 | 17.1 ms |
| 3 | 30° | 0 | 22/25 | 16.5 ms |
| 3 | 57° | 0 | 5/25 | 14.3 ms |
| 3 | 75° | 6 | 0/25 | 13.8 ms |
| 4 | 15° | 0 | 25/25 | 64.0 ms |
| 4 | 30° | 0 | 22/25 | 65.1 ms |
| 4 | 57° | 0 | 14/25 | 73.6 ms |
| 4 | 75° | 0 | 14/25 | 68.2 ms |

All 140 v4 windows contained ink; no transparent pixels were found. The v4 high-density 256px benchmark costs roughly 64–74 ms on this runner versus 14–17 ms for v3. Whiskey at 40/80/128px took 18.7/24.2/31.5 ms with a warm cache lookup of 0 ms at measured precision. These are one-run observations, not hardware-independent guarantees; future work should cache projected mark geometry independently of illumination.
