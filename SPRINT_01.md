# Sprint I — Four-object proof of concept

Version 0.1.0-alpha.1. Standalone source candidate; owner visual review and real-browser verification remain open.

## Completed
- Canvas-first drawing-command pipeline, independent of the game.
- Component-derived deterministic seeds; versioned normalized recipes with bounded inputs.
- Curved hatching, crosshatching, stippling, tapered lines, variable ink weight and clipping.
- Sphere, barrel, freight crate and cloth sack; material-specific geometry/detail.
- Three provisional profiles; laboratory with specimen selection, seed, style, scale, density, weight, contrast, angle, irregularity, background, PNG/JSON export and recipe editing/import.
- Visual audit contact sheet (64, 128, 256 and 512 px); 512 px column displayed at half size.
- 9 automated Node tests passed, including command determinism, clipping balance, resolution simplification, invalid input and Canvas command execution with test doubles.

## Baseline measurements
128 × 128 output, generation only: 30 repeated samples per cell in Node v24.24.0. These are warm process measurements, **not** real-browser end-to-end timing.

| Object | Compact JSON | Marks (segments/dots) | Median generation | p95 generation |
| --- | ---: | ---: | ---: | ---: |
| sphere | 152 B | 3,267 | 5.64 ms | 24.64 ms |
| barrel | 152 B | 5,456 | 7.51 ms | 15.22 ms |
| crate | 151 B | 3,624 | 3.81 ms | 10.84 ms |
| sack | 150 B | 2,817 | 4.95 ms | 8.73 ms |

All 16 sample cells are in benchmarks/metrics.json. Mark count includes generated hatch segments that may subsequently be clipped. Actual browser Canvas drawing time and final pixel performance have not been measured. Visual audit uses a dev-only SVG translation and Sharp/librsvg rasterization of the exact drawing commands, not the production Canvas adapter. Inspection verifies shape/layout and that paths are interpretable, not Canvas-specific antialiasing or UI behavior.

## Open checks and limitations
- Chromium launcher was present but its executable was missing in the execution environment. Real browser interactions (including export/import, responsive layout and rendering) could not be exercised. A browser-smoke script is supplied for execution with working Chromium; JS logic and Canvas adapter were tested separately.
- Owner visual approval pending. The current style is simplified book engraving, not the fine detail of a historic copperplate portrait. Sphere tone, cloth folds, material realism and hatching flow need further refinement.
- The three engraving profiles are provisional, not fully art-directed distinct mark algorithms. No general lighting controls or arbitrary orientation-field API yet.
- Transparency applies outside object surfaces; paper-colored marks/fills within shapes remain opaque.
- Wear control currently affects barrel and crate wood detailing only. No game integration, runtime SVG backend, production caching, characters, scenery, exhaustive material presets or full M2 implementation.
- Benchmark source images are generated audit artifacts, never referenced by the lab or engine at runtime. No fixture assets are required to render an illustration.

## Sprint gate
- [x] Standalone dependency-free implementation and usage instructions.
- [x] Four original templates from shared mark-making code, no runtime external images.
- [x] Deterministic command streams and recipe validation.
- [x] Four-resolution audit and per-object baseline generation metrics.
- [x] Portable source with tests.
- [ ] Real-browser manual or automated smoke test.
- [ ] Owner quality review of contact sheet.

Next: verify the browser smoke test and refine visual issues, then complete M1/M2 gates before constructing production commodities.
