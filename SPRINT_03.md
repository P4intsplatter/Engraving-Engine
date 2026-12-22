# Sprint III — Production commodities and host adapter

Version 0.3.0-alpha.1. Scope: M3 production collection and real-browser CI.

## Completed
- Chromium workflow, triggered by pushes to main / pull requests / manual dispatch. The Sprint 2 baseline workflow passed in [run 51178016902](https://github.com/P4intsplatter/Engraving-Engine/actions/runs/51178016902).
- 20 original production commodities across shared construction families, using stable IDs from Frontier-Freight D2D's data/goods.json. No original game artwork was traced or loaded. Actual game catalog has 40 goods; unsupported IDs preserve existing assets.
- Reusable sacks, tins, logs, stacked planar blocks, ingots, rock piles, fabric rolls, and other families using the existing mark/material engine. Improved small-icon stroke treatment applies only to commodities, preserving legacy artwork.
- Production chooser in the lab, plus an integration demo at the game's existing 40px display size (80px source).
- Bounded goods-art LRU cache, normalized recipe/size/style key, and a synchronous image URL adapter with a caller-provided SVG fallback. Existing game `ART.good(id)` interface can stay unchanged.
- 15 local automated tests passed, including all 24 Sprint 1 command hashes, deterministic production catalog, and cache eviction/fallback.
- [Visual proof sheet](benchmarks/sprint3/commodity-sheet.webp) shows all 20 goods at large and 40px scales. The diagnostic renderer proof is not a Chromium screenshot.

## Browser gate

Production CI checks 20 goods at 40/80/128 pixels, validating nonempty opaque ink, transparent corners, repeatable Canvas PNGs, cache hits, selection/import/export, responsive layout, and demo image loading. Browser timings and screenshots are uploaded as workflow artifacts. **Passed** in [production run 51179660471](https://github.com/P4intsplatter/Engraving-Engine/actions/runs/51179660471), including all 60 real Canvas size/commodity combinations and repeated raster checks. The CI runner reported median first-render timings of 1.70 ms at 40 px, 2.15 ms at 80 px, and 3.20 ms at 128 px across the 20 goods. Slowest observed 80 px render was 5.0 ms. Cached lookups were below the timer resolution at median; the cache retained approximately 382 KiB of encoded strings. These timings are a single CI-run baseline, not guarantees on player hardware.

## Size comparison (20 goods, 80px)
| Metric | Bytes |
| --- | ---: |
| Existing matching game SVGs (raw; distinct artwork) | 63,302 |
| Full engine source, including all legacy and studies | 59,565 |
| Explicit compact JSON recipes | 3,393 |
| Shared source + recipes, raw | 62,958 |
| Ideal concatenated gzip payload | 18,855 |
| Same diagnostic command output as lossless WebP icons | 70,778 |

The engine's total raw storage is only slightly lower than the existing simple SVGs at this scale; the larger advantage should arise from variations without shipping separate artwork. WebP comparison uses lossless 80px raster output of the diagnostic renderer, not identical browser pixels; gzip is an illustrative single combined transfer, not a measured network bundle. Development proofs and in-memory cache are excluded. See storage.json and existing-svg-sizes.json for details and reference commit. Never assume procedural generation always saves space.

## Open limits
- The actual game repository was inspected for catalog IDs and integration hooks, but **not changed**. The integration demo and adapter provide a low-risk staging step before connecting them to the game.
- Some similar goods rely on their label for distinction at 40px, e.g. copper/silver or beans/coffee. Material style and detail are still simplified relative to fine historical engravings.
- The engine intentionally retains legacy versions. No runtime SVG backend, persistent cache, portraits, or landscapes. Cold renders are synchronous; schedule/batch initial requests or reuse adapter cache, rather than redraw each frame.
- Real Chromium tests passed; subjective visual approval and performance on player hardware remain open.
