# D2D engraving profiles (v1.0)

These records encode the owner-approved art direction from G0, 2026-12-23. They are a versioned **authoring contract**, not implemented runtime configuration or a new renderer. The shared baseline and three role presets are intentionally related; the game uses the newspaper style for most larger, player-facing illustrations. Victorian trade-catalog art is for small goods/equipment. Fine-line engraving is reserved for select portraits, such as poker characters and prospective NPCs. There is no separate agricultural engraving style.

## Choose a role

| Record | Use | Status |
| --- | --- | --- |
| [d2d-1870s.json](d2d-1870s.json) | Shared historical ink language | Approved direction |
| [commodity-inventory-v1.1.json](commodity-inventory-v1.1.json) | Isolated goods and small icons | G0 sheet aesthetic approved; revised anti-mechanical guidance; All 42 commodities integrated in D2D |
| [newspaper-plate-v1.1.json](newspaper-plate-v1.1.json) | Primary larger player-facing art | Aesthetic approved; raster only; actual host review pending |
| [town-header-v1.0.json](town-header-v1.0.json) | 45 town headers, panoramic newspaper raster artwork | Owner-approved calibration; autonomous production underway |
| [fine-line-portrait.json](fine-line-portrait.json) | Selected character portraits | Reserved; proof pending |

## Manual prompt assembly (G0 / G1)

Select the role based on output purpose, not merely subject. A wagon can be a small catalog item or the focus of a newspaper scene. An animal in inventory uses commodity framing, not an independent agricultural aesthetic.

1. Resolve the exact parent and role profile versions. Apply baseline positive/exclusion clauses, then role-specific clauses and framing/output defaults. Role-specific constraints take precedence when they specialize the baseline. Do not silently mix roles.
2. Attach the subject reference and separately attach the applicable approved style reference, if available. Identify each reference's role in the prompt; the approved multi-specimen sheet is a markmaking benchmark, not a request to produce five items.
3. Identify the asset, intended use/slot, required identity, composition, essential detail and fidelity choice. Append optional owner direction. Generate one asset per request for production; use a contact sheet only for visual benchmarking.
4. Record the effective prompt and versions with the imported master, review and post-processing results. If a case needs different directions, make a revision or explicit override, not a silent profile change.

No generation provider or API integration is required. The manual route uses normal ChatGPT generation/import and existing account limits. These profile files do not perform generation, post-processing or approval.

See [G0 evidence and remaining gates](../benchmarks/g0/README.md). Before adding source/reference images, establish rights and permission to distribute.

The previous [newspaper 1.0 record](newspaper-plate.json) is preserved for provenance. Current 1.1 includes engraver's economy and forbids vectorization of newspaper plates. Do not apply a blanket contrast boost or hard threshold.

Commodity 1.1 incorporates G1 owner feedback: economical, interrupted and asynchronous hatch groups rather than regular grid or radial patterns. The previous [commodity 1.0](commodity-inventory.json) remains available for exact request provenance. All 42 commodities have been integrated in D2D (PRs #1–4). The owner-approved [Town Header v1.0 calibration](../benchmarks/town-header-v1/README.md) is an additive, separate newspaper specialization; see the [production procedure](../TOWN_HEADER_PRODUCTION.md).
