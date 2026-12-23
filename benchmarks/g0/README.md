# G0 aesthetic benchmark 01

**Date:** 2026-12-23  
**Owner decision:** keep the generated commodity aesthetic; use more detailed newspaper engravings for larger player-facing illustrations. Fine-line engraving is reserved for some portraits. No separate agricultural style.

[View benchmark contact sheet](benchmark-01.png).

- Benchmark ID: `g0-benchmark-01`
- Master: 1536 × 1024 PNG, 2,628,759 bytes
- SHA-256: `cff0f8a90dfb964d8bda8f25d04c460ed087969f638159b9e3bf4c46829bb8ac`
- Generation: ChatGPT image generation, one request for a five-specimen proof. Exact underlying image model not recorded; not reproducible from a seed.
- Source references (subject inputs, not style anchors): [canned peaches](../../references/canned_peaches.jpg), [cornmeal](../../references/cornmeal.png), [hard tack](../../references/hard_tack.jpg), [range cattle](../../references/range_cattle.jpg), [coffee beans](../../references/Coffee_beans.png).
- Technique: shared 1870s newspaper engraving language, slightly rougher and simpler trade-catalog treatment for small subjects. One whole and one cut peach motif, ground rather than whole corn, biscuit holes, preserved two-cattle composition, distinct beans, crisp dark ink, plain light background, generous sheet gutters.
- The benchmark is generated original artwork for authoring review; source rights/provenance are not independently verified. Do not treat this as clearance for production/distribution of individual assets. No production asset is approved or promoted by the sheet's aesthetic acceptance.

## Review

| Subject | Initial assessment |
| --- | --- |
| Canned peaches | Clear silhouette, believable metal contours, simple peach motif |
| Cornmeal | Good cloth and material interpretation; ground cornmeal instead of kernels |
| Hard tack | Good dimensional shading and recognizable perforations |
| Range cattle | Good shared markmaking; limited contextual grass; not a fully detailed newspaper scene |
| Coffee beans | Good marks but too similar to cornmeal in mass and sack posture; differentiate composition in individual generation |

## Remaining G0 work

- [x] Generate first contact sheet from varied reference input quality.
- [x] Owner approves commodity aesthetic and requests richer newspaper style for larger art.
- [x] Encode the direction in versioned role profile records.
- [ ] Make separate commodity masters (start with canned peaches, cornmeal and hard tack); differentiate coffee from cornmeal before approval.
- [ ] Compare actual 40px/80px inventory-scale results, including alpha and composition, and obtain approval or explicit deferral.
- [x] Generate and review a representative newspaper plate (three iterations). Owner approved iteration 3 as artistic direction; actual host-size review remains pending.
- [ ] Record individual generation attempt counts, active time, end-to-end time, processed file size, and review outcomes; the single sheet is not a per-asset productivity measurement.
- [ ] Verify relevant source rights before promoting art.

Owner directed moving into G1 after the compiler trial, retaining the remaining production review and measurements as G1 owner-trial gates. No individual production asset has been promoted. See below.

## Newspaper and compiler decision (2026-12-23)

[Approved newspaper direction, iteration 3](newspaper-03.png) (1672 × 941 PNG, 3,849,714 bytes, SHA-256 `5f90d7fcefc516f87e09f32a7277a1997bd1118f4d4ee4ed3f8783e2e613cae1`). Generated in ChatGPT; model unspecified. Revisions focused on narrative priority, selective contrast and engraver's economy (staggered stroke groups, breaks, implied texture, intentional omission). It is a style reference, not a shipped town asset.

[Compiler measurements](compiler-results.json): one fixed 60% brightness threshold followed by outline tracing and packed vector commands. The commodity samples were sheet crops; the town was iteration 3. The four compressed packed streams were 22.0, 37.8, 42.2 and 306.6 KiB; the 80px commodity WebPs were 3.5, 4.1 and 3.0 KiB, and the 512 × 288 town WebP 111.2 KiB. The single threshold sacrificed tonal information, especially the town's middle distance. These are not losslessly equivalent representations; no runtime browser speed was measured. The experimental compiler is not a production requirement.

**Owner decision:** contrast and fine/coarse detail need care; do not vectorize newspaper-level scenes. Preserve grayscale/raster master and derivative. Commodity vectorization remains optional and experimental, not part of G1. Avoid automatic hard thresholds and contrast boosts.

Proceed to G1 manual-assisted production trial; pending G0 inventory-size asset approvals, rights, active time and generation attempt measurements are explicitly carried forward, not silently marked complete.
