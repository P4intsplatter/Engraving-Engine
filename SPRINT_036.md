# Sprint 3.6 — Commodity catalog requalification
Engine 0.3.6-alpha.1 · 2026-12-22

## Shipped
- Thirteen additional goods use v4 projected constructions and stable surface-coordinate marks. Barrel/whiskey v4 is unchanged.
- Shared convex prism, tapered ingot, seeded irregular convex stone hull, cylindrical roll, and assembly composition. Stacked solids are drawn bottom-to-top even when offsets would fool a center-depth sort; rotating camera and scale controls remain available. The plate fits the complete assembly within the preview margin; extreme dimensions can be uniformly fitted rather than cropped.
- Material-aware face and round hatches, projected perforations, metal stamps, cylindrical peach labels, cloth roll cores/tails, wood grain, and fold details. Constant-radius marks use fewer samples than the barrel for speed.
- [Catalog review gallery](catalog-review.html): all 20 goods, legacy versus projected versions, four output sizes, filter by disposition and inspect individual recipes. [Contact sheet](benchmarks/sprint36/commodity-review.webp) shows 256/128/80/40 command-generation resolutions (larger panels resized for the sheet). The sheet is diagnostic SVG raster output, not runtime artwork.

## Individual dispositions
| Good | Version | Disposition / remaining refinement |
|---|---:|---|
| Hard Tack | 4 | Candidate; projected stack and perforations |
| Cornmeal | 2 | Deferred: deformable sack and loose grain |
| Salt Pork | 2 | Deferred: organic slab, rind and binding |
| Dried Beans | 2 | Deferred: deformable sack and seated beans |
| Roasted Coffee | 2 | Deferred: sack, beans and scoop |
| Canned Peaches | 4 | Candidate; projected tin rims and curved label |
| Iron Ore | 4 | Candidate; seeded convex fragments; organic texture still stylized |
| Copper Ingots | 4 | Candidate; tapered cast bars and stamped face |
| Silver Bullion | 4 | Candidate; tapered cast bars and stamped face |
| Placer Gold | 2 | Deferred: concave pan interior and occluding contents |
| Pine Timber | 4 | Candidate; parallel matching rings, aligned wood marks |
| Cedar Shingles | 4 | Candidate; tapered boards, coherent stacking |
| Hickory Spokes | 4 | Candidate; tapered spaced spoke blanks; sockets and shoulder detail later |
| Redwood Planks | 4 | Candidate; stable long-grain stack |
| Heavy Canvas | 4 | Candidate; rolled cores and attached sheet proof |
| Indigo Denim | 4 | Candidate; darker fabric marks and roll stack |
| Wool Blankets | 4 | Candidate; folded stack, soft-edge cloth details still simplified |
| Picks & Shovels | 2 | Deferred: compound tools and real attachment geometry |
| Frontier Whiskey | 4 | Candidate; previously reviewed barrel shading reference |
| Bituminous Coal | 4 | Candidate; dark irregular convex fragments |

Candidate means technically ready for visual review, not individually approved. Six deferred entries retain their original v2 recipes. Use `fallbackDeferred: true` in the host resolver to keep existing game art for those six; default resolver behavior is unchanged for backward compatibility. No game files were modified.

## Verification
27 local tests, including 94 legacy command-hash checks (24 + 10 + 14 + 46 fixtures), stable light-independent construction, unit normals/convex faces, explicit stack ordering, and extreme camera/scale bounds. Chromium test extended to 80 actual Canvas checks (20 × 4 sizes), legacy/projected gallery interactions and deep-link inspection; [Chromium CI run 51189679364](https://github.com/P4intsplatter/Engraving-Engine/actions/runs/51189679364) passed all 27 unit tests, 80 raster checks, gallery filters, imports/exports, mobile overflow, cache and deep-link inspection. The slowest cold render was whiskey: 33.8/39.2/47.8/69.6 ms at 40/80/128/256 px. New timber took 15.5/16.5/19.4/28.5 ms at those sizes; geometry/mark cost is hardware-dependent. The 20-goods cache used 392,364 approximate encoded-string bytes. See [browser metrics](benchmarks/sprint36/browser-metrics.json).

## Next gate
Visual acceptance of projected candidates, explicit deferred fallbacks, and measured browser timing. The irregular solids are convex pieces, not a general-purpose depth-buffer renderer; some complex intersecting objects will need different assembly/occlusion techniques. Fabric, wood grain, and cast metal remain stylized. Do not deploy to the actual game or start M4 until the review disposition is agreed.
