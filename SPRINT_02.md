# Sprint II — Shading and material refinement

**Engine:** 0.2.0-alpha.1. **Baseline:** Sprint 1 commit on main. **Status:** implemented; visual review and real-browser verification outstanding.

## Delivered

- Version 2 templates use continuous, variable-width filled ink ribbons with tapered ends, independent hatch families and softly graduated tones. The legacy segment-based renderer remains available through template version 1.
- Analytic sphere/cylinder/plane/cone surface normals and directional light azimuth/elevation controls, separate from hatch angle.
- Shared wood-grain, reflective iron, cloth weave, granular stone, leather pore, and fine skin-stipple material methods. Copperplate remains the primary art target; alternate profiles are provisional.
- Four refined original specimens plus cube, cylinder, cone, six material studies, and five-tone strip (14 selectable subjects total).
- Laboratory version selector, directional-light controls, study selector and throttled thumbnail refresh. Old JSON recipes import without migration; new recipes default to template v2.
- Exact SHA-256 regression fixtures for 24 v1 command streams (four objects, three profiles, two resolutions).
- Reviewed diagnostic images: [v1/v2 comparison](benchmarks/sprint2/comparison.webp), [materials](benchmarks/sprint2/material-studies.webp), [lighting](benchmarks/sprint2/lighting.webp), [tone strip](benchmarks/sprint2/tone-strip.webp). All are development-only outputs; runtime has zero raster assets.

## Acceptance and measurement

- [x] Four original subjects remain recognizable at 64 and 128 px; refined rendering inspected at larger scales.
- [x] Reusable shading supports sphere, planar cube, cylinder, cone and cloth/organic form studies.
- [x] Light rotation visibly changes shaded surfaces without changing their source geometry.
- [x] Six candidate material treatments are distinguishable in the labeled studies; artistic refinement continues.
- [x] Five tonal patches measured monotonically darker (mean RGB-channel values 235.7, 219.5, 184.1, 135.1, 101.5 on the diagnostic raster).
- [x] 13 automated Node tests pass, including the 24 fixed legacy hashes, lighting, deterministic studies, recipe validation and Canvas adapter with test doubles.
- [x] No runtime external dependencies, image requests or game-specific state.
- [ ] Actual browser smoke test and representative-hardware performance.
- [ ] Owner aesthetic review.

### Generation-only measurements, 128 × 128

| Object | Recipe | Median | p95 |
| --- | ---: | ---: | ---: |
| sphere | 152 B | 9.64 ms | 25.07 ms |
| barrel | 152 B | 13.64 ms | 26.78 ms |
| crate | 151 B | 9.37 ms | 21.62 ms |
| sack | 150 B | 5.49 ms | 19.13 ms |

Thirty warm-process samples per cell, Node v24.24.0. The 16-cell 64/128/256/512 dataset is in benchmarks/sprint2/metrics.json. These are generation-only measurements, not end-to-end Canvas timings; p95 sometimes exceeds the proposed 20 ms small-artwork budget. Mark counts are not directly comparable to v1 because v2 counts continuous ribbons/dots rather than short stroke segments.

## Limitations and decisions

- Geometry is still stylized, not historical portrait-quality. Material studies share one simple surface shape; cloth, leather and skin will need subject-specific detailing as production templates develop.
- Light is a 2D/analytic shading model, not physical 3D rendering. Some fine decorative details retain manually authored tonal treatment. Shadows are approximate.
- Chromium's executable remains absent locally. Browser-smoke.py was expanded for versions, lighting and the study selector but could not run; the real Canvas backend and browser UI remain to be verified. The audit uses a diagnostic SVG translation of shared drawing commands via Sharp/librsvg. No SVG runtime backend is implied.
- Transparent canvas background still retains opaque paper-colored fills inside object surfaces.
- No image cache, actual game integration, portrait engine or landscape generator yet. Generation has a higher art-quality cost than v1; use on-demand output, not frame-loop rendering.
- Previous recipes remain valid. Never silently promote v1 to v2; the lab permits explicit switching.

## Next

Finish browser verification and any necessary M1/M2 performance and aesthetic fixes, then start M3: production commodity families and the host adapter. Extend common material and geometry tools rather than writing one-off drawing code.
