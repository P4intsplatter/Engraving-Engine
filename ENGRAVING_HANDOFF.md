# Engraving Engine — Production handoff

**Date:** 2026-12-23 · **Project specification:** 2.0 · **Workflow:** G1.2, first G2 integration complete · **Owner:** P4intsplatter

> **2026-12-24 continuation:** Engine PR #6 is merged. See the [current README](README.md) and [housekeeping audit](REPOSITORY_HOUSEKEEPING.md) for current navigation and reference dependencies. The status below records the original handoff snapshot.

## Start here

This is the continuation brief for a new conversation or developer. The owner wants a practical art-production tool for Dust to Dollars (D2D), an 1870s American West merchant game, not an engraving algorithm research project. The first batch has proved the workflow in the live market. Prioritize actual art production; change the tool only when a demonstrated bottleneck warrants it. Preserve the procedural lab for specialized or dynamic uses.

- [Engraving Engine repository](https://github.com/P4intsplatter/Engraving-Engine)
- [Engraving Studio](https://p4intsplatter.github.io/Engraving-Engine/engraving-studio.html)
- [D2D game repository (main)](https://github.com/P4intsplatter/D2D) — use this, not the older Frontier-Freight repository.
- [EngravingProject.md](EngravingProject.md) — governing specification and cost policy; [profiles/README.md](profiles/README.md) — current role definitions; [G1_HANDOFF.md](G1_HANDOFF.md) — chronological implementation notes. This handoff supersedes outdated workflow/status statements in earlier notes, not the underlying technical contracts.
- [D2D commodity integration documentation](https://github.com/P4intsplatter/D2D/blob/main/docs/COMMODITY_ART.md) — batch checksums and post-integration fixes.

## Verified status at handoff

| Milestone | Status |
| --- | --- |
| G0 baseline and commodity/newspaper art direction | Owner approved; original benchmark and profile history retained |
| G1.2 manual generation, import, cleanup, batch approval/export | Implemented and used successfully by owner |
| D2D first integration | [PR #1](https://github.com/P4intsplatter/D2D/pull/1) merged; owner confirmed all 20 engravings display in market |
| Pine Timber alpha correction | [D2D PR #2](https://github.com/P4intsplatter/D2D/pull/2) merged; visual check of corrected image in game still outstanding |
| Full Studio catalog | [Engine PR #6](https://github.com/P4intsplatter/Engraving-Engine/pull/6) **OPEN at handoff**; merge before batch two; adds separate 42-item production catalog while preserving 20 procedural recipes |
| Repo housekeeping | Pending; no production files deleted or relocated yet |
| Larger newspaper illustrations and portraits | Aesthetic proof established for newspaper; dedicated production workflows pending; portrait proof pending |
| Automated/direct AI provider connection | Deferred, optional only; no enabled billing, authentication or automatic generation |

The Engine main branch was at `3c65c1204326492b2aa13811673b15f9eebfd8e0` when checked; D2D main at `bb624f90dfd90efd5a06b7658ad647711685ca90`. Recheck current main and PR states before making changes. Engine PRs #1–5 have merged; G1.2 had 20 passing focused production tests, and PR #6 had 21 passing focused tests. D2D's commodity regression verified all 42 resolver paths, offline paths and 20 PNG headers. Full game test suite/validator and automated live browser smoke were not run in our partial working copies. Owner testing is stronger evidence of the actual market display than a synthetic preview; don't claim unperformed automated tests.

## Art direction: one family, three roles

- Shared baseline: [d2d-1870s.json](profiles/d2d-1870s.json). Nineteenth-century American wood engraving; monochromatic ink, varied/tapered outlines, form-following strokes, selective crosshatching/stippling, restrained contrast and meaningful negative space. Paper aging belongs to the game's backdrop, not every asset.
- **Commodity / inventory:** [commodity-inventory-v1.1.json](profiles/commodity-inventory-v1.1.json). Moderately bold, somewhat rough Victorian trade-catalog art. One readable compact subject, recognizability at 40/80 px, transparent exterior and minimal ground detail. Approved visual benchmark: [benchmark-01.png](benchmarks/g0/benchmark-01.png). Livestock icons use this role, not a separate agricultural profile. Distinguish mules, oxen, cattle and horses by anatomy and silhouettes, not more decoration.
- **Newspaper / larger illustrations:** [newspaper-plate-v1.1.json](profiles/newspaper-plate-v1.1.json). Primary player-facing narrative art, towns, events and scenes. Fine and coarse marks in the right places: foreground faces/actions and material cues may be detailed; secondary buildings, distant crowds, sky and street can be lightly suggested. Never blanket sharpen, crush midtones, hard threshold, or vectorize newspaper-level scenes. Keep native grayscale raster masters.
- **Fine-line portrait:** [fine-line-portrait.json](profiles/fine-line-portrait.json), reserved for poker characters and future NPCs as needed. Not yet a production-tested preset.

The owner's central insight is engraver's economy: period artists did not uniformly fill every surface. Hatch groups stop/restart at different points, lengths, angles and spacings; show natural gaps, local irregularity and selective density. Mechanical crosshatch grids, synchronized radial marks, repeating texture fields, artificially distressed overlays and unnecessary details look synthetic. Preserve tonal hierarchy and deliberate empty space instead of merely adding noise or increasing contrast. Preserve subject identity and essential composition while allowing a genuine period reinterpretation rather than tracing.

Both ChatGPT and Gemini are valid manual generators. Gemini/Nano Banana was preferred for rougher peaches, while ChatGPT gave a better cornmeal reinterpretation; do not globally favor one provider from those tests. Try the existing approved profile first. Source and separate style benchmark serve different purposes; generate one asset at a time, save approved assets to a batch. Retain older profile versions for provenance.

## Production workflow (G1.2)

1. Open `engraving-studio.html` on Pages HTTPS, or serve with `python3 -m http.server 8000` on localhost. Choose a commodity ID; use a repo reference or paste/upload a vetted image (PNG/JPEG/WebP). If a default path fails, paste/upload; reference-folder changes must also update the Studio's `refPaths`.
2. Choose **Reinterpret** (default), **Restore** (repair only an existing engraving), **Reimagine** (more composition freedom), or **Use reference directly** (skip generation). Set optional provider/model and artistic direction.
3. Prepare request, copy compiled prompt, copy source and benchmark images into the chosen generator's normal account. Generate one candidate, then copy the actual image (not its URL) and paste into the Studio; file upload/download is fallback when clipboard permissions or formats fail.
4. Review raw image, 40/80px paper/dark background previews and 256px detail. Check identity, crop, internal whites, actual transparency and comparable contrast. The Engine preserves grayscale, safely removes a connected near-white exterior when the border guard permits, and optionally removes small isolated alpha debris. Inspect warnings rather than automatically rejecting or accepting ambiguous backgrounds.
5. Click **Save to batch**: this is explicit owner acceptance; there is no separate approval checkbox or repeated rights note. Owner vets sources before import, and missing per-asset rights notes do not imply an independently verified license. Reprocess/review/save again to replace; one accepted entry per ID; removal/clear is explicit.
6. Repeat for each commodity; download one batch ZIP before closing/refreshing the tab. The queue is tab-local, not durable; no saved-session resume. The browser may re-encode a copied image: the master is exact imported bytes, not necessarily the generator's original encoding.

The batch holds `assets/masters/<id>/<request-id>.<ext>`, `assets/commodities/<id>.png`, `metadata/<id>/manifest.json`, `metadata/<id>/request.json`, and a root `manifest.json` index. Approved images are 80×80 RGBA, consistently padded; no blanket contrast adjustment or forced binary threshold. Original masters are unchanged by cleanup.

## Storage and game integration

Keep three responsibilities separate.

| Location | What belongs there |
| --- | --- |
| Engraving Engine | Authoring code, profiles, curated rights-cleared benchmark/references, tests, documentation; do not accumulate batch ZIPs or all masters |
| Private owner Drive/archive | Original batch ZIPs, imported full-resolution masters, per-asset manifests/requests, source references and applicable licenses/attribution |
| D2D | Only finished approved runtime derivatives, compact integration records and resolver/cache/validation changes |

Batch one `engraving-batch-2026-12-23.zip` had 20 approved entries, 40 verified master/derivative hashes, 146,151 bytes of PNG derivatives, ~44.9 MB full-resolution masters and ~45.26 MB ZIP. Owner should keep this private archive; don't assume cloud backup has been made. In D2D, copy only the derivative to `art/goods_<id>.png` after verifying approval, asset IDs, dimensions, alpha and SHA-256. Do not copy the 45 MB of masters into the public game repo. Avoid a runtime dependency on the Engine or any AI service.

D2D `src/ui/fmt.js` has explicit `APPROVED_GOOD_ART` IDs; `ART.good(id)` selects PNG for those IDs and existing SVG for others. Never remove the SVGs until deliberate later cleanup; this is selection fallback for unpromoted IDs and rollback, not an automatic retry on PNG load failure. Update allowlist, `sw.js` PRECACHE and release VERSION (pine fix bumped dtd-v26 to dtd-v27; recheck actual current version); do not disturb the separate map cache. `validate.js` checks resolved files and 80×80 RGBA PNG dimensions; `tests/commodity-art.test.js` checks paths and cache entries. `npm test` and visual/offline smoke in full checkout, including market/inventory. Open a reviewable PR, owner merges; do not automatically deploy.

Pine timber initially retained an opaque white exterior because content touched frame. We repaired from original master using one-pixel white padding and existing connected-exterior cleanup, preserving enclosed highlights; the approved runtime derivative changed and new hash is documented separately from original batch hash. Do not regenerate it unless owner requests. Six other original processing warnings remain documented (cornmeal, denim, salt pork, silver bullion, spokes, blankets); owner reported the first 20 show fine, so only revisit when an actual defect is seen.

## Remaining production batch

Current D2D catalog comprises **42 goods; 20 PNG illustrations integrated, 22 remaining**. Recheck `data/goods.json` before a new batch; IDs below are authoritative at this handoff.

| Category | Remaining IDs |
| --- | --- |
| livestock | `trail_mules`, `draft_oxen`, `range_cattle`, `breeding_horses` |
| food | `dried_salmon` |
| ore | `lead_galena` |
| textile | `beaver_pelts`, `silk_ribbons` |
| tool | `barbed_wire`, `blacksmith_anvils`, `assay_scales` |
| weapon | `cap_ball_revolvers`, `lever_rifles`, `brass_ammunition` |
| luxury | `havana_cigars`, `parlor_organs`, `pocket_watches` |
| fuel | `charcoal_sacks`, `kerosene_drums` |
| medicine | `quinine_tincture`, `laudanum_vials`, `surgeon_kits` |

Start with the four livestock entries using commodity profile 1.1, then the other goods. The owner supplies or vets references; do not invent a new aesthetic profile prematurely. The original procedural catalog is not the same as the production target list. Merge PR #6 and verify the full selector first; references may need remapping for the owner's newly organized `references/Commodities/` folder (current main's `refPaths` still uses some older paths). Paste fallback already works. User can produce/manage batches without downloading individual files.

## Repository housekeeping — next separate PR

1. Audit current tree and reference dependencies before changing navigation or moving files. Engine previously reported about 193 MB of repository storage; deleting tracked files does not automatically shrink historic Git objects.
2. Make Engraving Studio the primary landing experience, with procedural lab, Reference Studio, relevant benchmark/gallery and documentation accessible as secondary tools. Preserve existing URLs or redirects where practical; update links and smoke test.
3. Preserve `EngravingProject.md`, archived 1.7 spec, `profiles/`, active benchmark, working refs, `src/production/`, tests, procedural code and reference editor. Preserve accepted profile history and existing fallbacks; no gratuitous rewrites.
4. Consolidate superseded experiments and duplicate/temporary exported images only after confirming dependencies, rights, backups and owner approval of actual removals. Keep reference content/distribution rights in mind; public repo is not a private artwork archive. Do not assume all older illustrations are public domain or automatically rights-cleared. Avoid destructive history rewriting.
5. Verify GitHub Pages paths (including case-sensitive filenames), CLI tests and browser smoke before a cleanup PR. Do not bundle this with game integration or the art production batch.

Security note: owner received a GitHub secret-scanning alert for Proctorio Registration Key in `references/generated/Felix Octavius Carr Darley - The taking of fort.png` at commit `624e4b83`. Commit/file confirmed; actual matched credential was not examined. Likely accidental binary-pattern match, not established account compromise. Owner can review alert directly in GitHub; dismiss only if confirmed false positive, otherwise revoke/rotate actual credential via its owner/provider. Do not expose matched values, disable secret scanning, erase history, or change repository security settings merely to silence a warning. Alert resolution not independently verified.

## Next priorities and guardrails

- Merge catalog PR #6 if still open; check the pine timber fix in game and selector/reference paths.
- Complete safe repository housekeeping as a separate focused PR.
- Produce remaining 22 commodities, beginning with livestock; review at actual game size, one batch ZIP, then integrate into D2D with existing fallback/caching pattern.
- Only then establish a separate raster-only newspaper production workflow for larger town/event scenes. Determine actual slots/dimensions from D2D rather than prematurely building a universal editor; portraits later when needed.
- Keep controls simple; the owner prefers copy/paste, acceptance and one download over fine-tuning and repetitive forms. Do not refactor procedural mark engines just to make generative output. No automatic publishing.
- Continue using existing ChatGPT subscription or other manually chosen generator through supported normal interfaces. No credential collection, session/cookie reuse, scraping, API authentication, paid calls or charges without explicit approval; official API integration is optional and deferred. No new provider dependency just to automate an already adequate workflow.
- Reassess aesthetics in the game, not in isolation. Change profiles in versioned revisions only when a demonstrated production problem warrants it.

**Suggested new-chat kickoff:** “Read `ENGRAVING_HANDOFF.md` and the current Engine README/profile records. Check PR #6, then propose and carry out safe repository housekeeping without disrupting the working production Studio or procedural editor. After that, continue the remaining D2D commodity batch.” 
