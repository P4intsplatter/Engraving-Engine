# Sprint 3.5 — Geometry-first correction
Engine 0.3.5-alpha.1 · 2026-12-22

## User review addressed
The earlier log stack used inconsistent rear ends; barrel top and bottom hoop arcs were drawn independently. This sprint replaces those constructions with shared solid geometry projected orthographically into Canvas commands.

## Shipped
- Shared camera, vector math, revolved cross-sections, visible side regions and end caps, convex polygon extrusion.
- Six version-3 templates: barrel, whiskey, pine timber, cylinder, cone, cube. Timber is three touching parallel cylinders; hoops are subsets of the same barrel profile. The two barrel end radii match, and equal-radius sections have identical orthographic projections up to translation.
- Lab camera azimuth/elevation, physical width/height, barrel bulge and wireframe mode. Camera and geometry settings are serializable recipe inputs; view is a render option.
- Version 1 and 2 remain callable; the 20-entry GoodsArt adapter defaults to latest per template, with an optional explicit templateVersion.
- 20 local tests passed, including 34 exact legacy hash comparisons and numerical sweeps across camera angles and geometry limits.

## Visual proof
[Diagnostic comparison](benchmarks/sprint35-geometry.webp): columns are legacy v2, new v3, construction wireframe, v3 alternate camera. Rows: barrel, timber, cylinder, cone, cube. The sheet is development evidence, not a runtime artwork asset. Produced via the diagnostic SVG adapter, not Chromium.

## Limits and next gate
Orthographic projection is deliberate; no arbitrary mesh rendering, perspective, or general-purpose depth buffer yet. Convex solids and touching parallel logs use explicit visibility and depth ordering. Projected hatching is still a first pass; material fidelity, shadows, and irregular texture need review. The v3 legacy hatch-angle adjustment is disabled in the lab because projected marks follow surface geometry instead. Remaining 18 production goods retain v2 and have not passed visual requalification. No actual game files changed.

Sprint 3.6: requalify the full catalog and improve shared planar/irregular geometry and materials. Do not begin M4 buildings/vehicles until commodity geometry and visual quality are accepted. **Chromium CI:** [Run 51182563970](https://github.com/P4intsplatter/Engraving-Engine/actions/runs/51182563970) passed all 20 unit tests, geometry-control interactions, export/import, mobile overflow, and 60 actual Canvas commodity raster checks (20 goods × 3 sizes), plus cache and integration-demo checks. Single-run timings for timber: 9.4 / 9.4 / 14.7 ms; whiskey: 11.5 / 9.0 / 9.8 ms at 40 / 80 / 128 px respectively. Warm cached lookups for both measured 0 ms at reported precision. These are runner-specific observations, not universal performance guarantees. Visual acceptance remains open.
