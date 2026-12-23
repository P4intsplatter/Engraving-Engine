# Engraving Engine — Dust to Dollars Asset Production

**Project specification 2.0 (new direction); current software 0.3.11-alpha.1 (Sprint 3.11).**

The primary goal is now a streamlined reference-to-engraving production workflow: supply a reference image, use a persistent D2D historical style profile and a generative artist to interpret it, automatically prepare the result, approve it, and export game-ready files. The existing procedural engine and Reference Studio remain available and unchanged, particularly for dynamic artwork where procedural rendering is useful.

## Approved artistic direction (G0 in progress)

The [versioned D2D profiles](profiles/README.md) define one visual family: moderately bold Victorian trade-catalog engraving for inventory goods, more detailed newspaper wood engraving for larger player-facing art, and reserved fine-line portraits. The [first benchmark sheet](benchmarks/g0/benchmark-01.png) has an owner-approved commodity aesthetic. See [G0 evidence and open gates](benchmarks/g0/README.md); individual commodity and newspaper proofs are still pending.

## Production Studio — G1.2

Open [Engraving Studio](engraving-studio.html) after starting the existing static HTTP server (localhost or HTTPS). Choose any of the 42 D2D commodities (including livestock) and reference, copy the prompt and images into your preferred generator, then copy its result and paste into the Studio. File upload/download remains available. Review 40/80 px and click **Save to batch**; select the next commodity and repeat. Download one batch ZIP at the end with all accepted native (as imported) masters, ready-to-use PNGs, per-asset requests/manifests and a batch manifest. The queue is tab-local: download before refresh/close. A saved asset may be replaced or removed only explicitly. Owner vets sources before use; a repeated rights note is no longer required, and no rights status is inferred. G1.1 provider/model provenance, reference modes, optional conservative alpha cleanup and commodity profile 1.1 are unchanged. No AI connection or automatic repository writes. See [G1 handoff](G1_HANDOFF.md).

The production selector now covers the full 42-good D2D catalog; the original 20-item procedural catalog remains unchanged. The first batch has been integrated in D2D; remaining targets require their own subject references and owner review.

## Roadmap

- **G0:** prove the aesthetic and manual ChatGPT-assisted workflow on a few representative references.
- **G1:** initial manual-assisted commodity studio implemented for owner trial; remaining acceptance checks pending.
- **G2:** review all 20 commodity IDs; promote approved images and preserve existing fallbacks.
- **G3 (optional):** investigate a documented subscription-backed integration; consider official API/local providers only with explicit approval. The manual route remains supported.
- **G4:** expand the approved asset library as the game needs it.

Start by using the owner's existing ChatGPT account through its normal image-generation features and manually importing the selected image. The app will not directly call ChatGPT in the MVP; API billing is separate, and any direct integration requires eligibility and authorization. No additional paid service, authentication implementation, or runtime AI dependency is required for the initial workflow.

See the [version 2.0 project specification](EngravingProject.md) for the authoritative architecture, style profile, acceptance gates, cost policy, and asset lifecycle. The [archived version 1.7 specification](EngravingProject-v1.7.md) retains the original procedural roadmap and technical decisions.

## Existing procedural implementation

The following sections document what is currently implemented. This is the existing Sprint 3.11 lab and reference editor, not the proposed G1 production studio. All established commands and integrations remain available.

## Run
Clone or download this repository, open a terminal in its root, and run:
```sh
python3 -m http.server 8000
```
On Windows, use `py -m http.server 8000` if Python is installed under the Python Launcher. Open **http://localhost:8000/** in your browser. No npm installation, build step, internet access, or framework is needed. The HTML uses native modules, so serve it rather than double-clicking it.

Select one of the 20 production commodities, four specimens, or a surface/material study and adjust the recipe and light. Barrel and whiskey now default to version 4, with stable surface-following marks; version 3 remains selectable for direct comparison. Select **Load barrel lighting benchmark** to recreate the reported settings at 30° (change only elevation to 57°). Thirteen more commodities now default to v4 projected assemblies; the cylinder, cone, and cube retain version 3. Use the [catalog review gallery](catalog-review.html) to compare every commodity with its legacy version at 40, 80, 128, or 256 px. Six deferred goods retain v2. Camera azimuth/elevation, width/height and barrel bulge are editable; choose Wireframe to inspect construction. Explicit legacy versions remain available. Export a PNG or compact JSON from the preview. The JSON editor is editable: apply valid JSON to reproduce an illustration. The transparent option leaves the background clear; filled paper-colored object surfaces retain opaque negative-space ink treatment.

## Reference Studio
Open [Reference Studio](reference-studio.html). Choose an asset, upload a reference, trace or edit the construction, then Save path to library or Clear. The asset selector opens the latest locally saved draft first, otherwise the canonical repository path, otherwise a blank construction. Save downloads `data/<commodity_id>.json` by filename and saves a local draft. Move the JSON into the root data folder and commit it; the webpage cannot write to GitHub directly. Clear affects the current construction, not saved files. JSON import and repository reload remain under Recipe JSON.

### Reference tracing
- **Trace action: Add layer** is the default. Trace shaded artwork first, then use Trace line art or Trace silhouette to add editable, ink-only components above it. These outlines do not erase the stippling. Switch individual components to Outline only or Shaded / material in Layer type. Choose Replace construction explicitly to retrace from scratch.
- **Move object:** drag a component or multi-selected group inside the construction window. Cutouts and captured tones travel with it; one Undo edit restores the operation. **2.5× zoom:** magnify around a selected vertex or component, use Pan to reposition the view, then Edit points to adjust vertices. Zoom/pan never change the recipe.
- **Trace shaded artwork:** for colored illustrations, photos on a uniform background, or artwork with light/shadow. Background-distance segmentation finds the exterior independently of luminance, then captures a compact, quantized tonal control mesh per form. Seeded stipple density and size reproduce highlights/shadows and accent tonal transitions. Background tolerance controls how close to the border color a pixel may be; lower values retain pale edges. Tone detail controls mesh resolution. Line density, contrast and weight tune the ink. Select components and choose Use material shading to drop captured tones.
- **Trace line art:** detects enclosed regions from thresholded line drawings. **Trace silhouette:** detects external outline using the existing threshold. Outline settings allow gap closing and independent outline strokes.
- Manually correct vertices, cutouts and layers, select multiple components to assign materials/surfaces. Basic SVG including local inline gradient definitions is supported; scripts and external references remain disallowed.

Reference recipes remain code-generated, with numeric geometry and optional compact 4-bit tone control fields rather than embedded source images. Tone fields approximate the fixed reference lighting and are not inferred 3D materials; similar-colored object/background boundaries and fine details may require editing. Old recipes render unchanged. The optional `toneField` and `inkOnly` fields require a supporting engine version. Existing SVG fallbacks remain in place pending owner approval.

## Source
- `src/reference/`: polygon validation, local raster tracing, material-aware shallow relief engraving and authored presets.
- `src/engine.js`: public render and command-generation API.
- `src/core/`: normalized JSON recipes, styles, independent component seeds, drawing command model.
- `src/primitives/marks.js`: legacy mark generation; `flow.js`: smooth, tone-dependent tapered ink ribbons.
- `src/primitives/surface-engraving.js`: stable UV mark fields, slope-aware tonal normals, tapered ribbons and projected-spacing limits.
- `src/templates/barrel-v4.js`: barrel/whiskey shading reference.
- `src/core/assembly.js`: convex prisms, seeded irregular stone hulls, shared face geometry.
- `src/templates/commodities/projected-catalog.js`: projected rigid assemblies, face/round material engraving, conservative plate fitting.
- `src/integration/catalog-review.js`: explicit candidate/deferred catalog dispositions.
- `src/core/geometry.js`: orthographic projection, revolved profiles, convex extrusions, shared rings and visible boundaries.
- `src/templates/projected.js`: projected v3 templates and wireframe construction.
- `src/core/surfaces.js`: analytic surface normals and directional illumination.
- `src/materials/materials.js`: wood, iron, cloth, stone, leather, skin treatments.
- `src/templates/objects.js`: preserved v1 templates; `objects-v2.js`: refined templates; `studies.js`: geometric and material studies.
- `src/renderers/canvas.js`: Canvas adapter.
- `src/templates/commodities/`: 20 catalog-aligned goods, shared construction families.
- `src/integration/goods-art.js`: bounded cache and synchronous image-URL resolver.
- `lab/`: lab only; not required to integrate the engine.
- `benchmarks/`: inspection images and measured results; not runtime assets.

## Basic integration
```js
import {EngravingEngine, defaultRecipe} from "./src/engine.js";
const engine = new EngravingEngine();
const recipe = defaultRecipe("barrel", "copperplate", 18472);
const {canvas, renderMs, markCount, recipeBytes} = engine.render(recipe, {
  width: 128, height: 128, renderer: "canvas", background: "transparent"
});
document.body.append(canvas);
```
`generateCommands(recipe, options)` produces serializable drawing commands without requiring a DOM. It validates recipe and options even if imported from a saved JSON file. Recipe schema version remains 1. New recipes default to v4 for barrel and 14 commodity candidates, v3 for cylinder, cone and cube, and v2 otherwise. Explicit older recipes retain their existing geometry and marks, including previously released v4 barrel/whiskey. The optional light overrides are `lightAngle` and `lightElevation` for versions 2–4. Versions 3 and 4 support `cameraAzimuth` and `cameraElevation` overrides and a `bulge` parameter (effective on barrel/whiskey); their width and height act in world space. Use `view: "wireframe"` as a render option, not a saved recipe field. The legacy hatch angle override has no effect on projected surfaces; the lab disables it. The optional `overrides` object stores supported style adjustments. The 32–1024 pixel output range is validated; the lab offers four standard sizes. Width/height are geometry scales, and wear affects wood-grain detail. The renderer draws only generated code commands; the benchmark images are not runtime assets. The optional goods adapter caches generated PNG URLs. The engine itself remains uncached and stateless.

## Game integration
The 20 production entries match the actual D2D goods IDs in Frontier-Freight. Run [integration-demo.html](integration-demo.html) for the actual 40px inventory display size, backed by 80px renders.

Copy the engine's `src/` folder into a standalone directory in the game (for example `art/engraving/src/`), then in the game's `src/ui/fmt.js`:

```js
import { makeGoodsArtResolver } from '../../art/engraving/src/integration/goods-art.js';
const goodArt = makeGoodsArtResolver({
  fallback: id => `art/goods_${id}.svg`,
  size: 80,
  fallbackDeferred: true // keep existing art for six explicitly deferred IDs
});
// In the existing ART object:
// good: goodArt,
```

Existing `ART.good(id)` callers can remain unchanged. Unsupported IDs and render failures use the previous SVG URL. The adapter returns a cached data URL for supported IDs; no markup or game state changes are required. The default 2 MB / 64-entry LRU counts approximate encoded string bytes, not browser decoded-image memory. Use explicit cache budgets or retain the instance per host session. This repository does not modify the actual game.

## Test
Run `npm test` or `node --test tests/engine.test.js` (Node 22+ recommended). No npm install needed.
Optional browser smoke test: `python tests/browser-smoke.py` with Python Playwright and a working Chromium, while the server runs. CI installs the browser separately from the runtime and runs on pushes to main, PRs, and manual dispatch. Optional visual audits: `node tests/sprint3-audit.mjs` (current), `node tests/sprint2-audit.mjs` and `node tests/visual-audit.mjs` (legacy) with Sharp available as a development-only dependency. The shipped engine and lab do not use Sharp or Playwright. See SPRINT_03.md for test results and limitations.

## Current next step

Trial **G1** in [Engraving Studio](engraving-studio.html) with canned peaches, then cornmeal and hard tack. The approved newspaper proof is raster-only; remaining production review and measurements carry forward from G0. The initial G1 slice is ready for owner review; do not promote assets until approved. The legacy commodity quality gate and M4–M7 expansion roadmap are suspended as prerequisites for the new production workflow.

Historical procedural benchmarks remain available: [production commodity sheet](benchmarks/sprint3/commodity-sheet.webp), [CI runs](https://github.com/P4intsplatter/Engraving-Engine/actions), [Sprint 3 handoff](SPRINT_03.md), [Sprint 3.5 geometry comparison](benchmarks/sprint35-geometry.webp), [geometry handoff](SPRINT_035.md), [barrel shading proof](benchmarks/barrel-shading.webp), [shading handoff](SPRINT_035_SHADING.md), and [Sprint 3.6 commodity review](SPRINT_036.md).
