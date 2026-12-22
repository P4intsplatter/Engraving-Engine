# Engraving Engine — Sprint II
Version 0.2.0-alpha.1 · Standalone Dust to Dollars subsystem.

## Run
Clone or download this repository, open a terminal in its root, and run:
```sh
python3 -m http.server 8000
```
On Windows, use `py -m http.server 8000` if Python is installed under the Python Launcher. Open **http://localhost:8000/** in your browser. No npm installation, build step, internet access, or framework is needed. The HTML uses native modules, so serve it rather than double-clicking it.

Select one of the four specimens or a surface/material study and adjust the recipe and light. Switch between illustration versions 1 and 2 for the original four objects. Export a PNG or compact JSON from the preview. The JSON editor is editable: apply valid JSON to reproduce an illustration. The transparent option leaves the background clear; filled paper-colored object surfaces retain opaque negative-space ink treatment.

## Source
- `src/engine.js`: public render and command-generation API.
- `src/core/`: normalized JSON recipes, styles, independent component seeds, drawing command model.
- `src/primitives/marks.js`: legacy mark generation; `flow.js`: smooth, tone-dependent tapered ink ribbons.
- `src/core/surfaces.js`: analytic surface normals and directional illumination.
- `src/materials/materials.js`: wood, iron, cloth, stone, leather, skin treatments.
- `src/templates/objects.js`: preserved v1 templates; `objects-v2.js`: refined templates; `studies.js`: geometric and material studies.
- `src/renderers/canvas.js`: Canvas adapter.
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
`generateCommands(recipe, options)` produces serializable drawing commands without requiring a DOM. It validates recipe and options even if imported from a saved JSON file. Recipe schema version remains 1. New recipes default to template version 2; version 1 retains the original geometry, marks and defaults. The optional light overrides are `lightAngle` and `lightElevation`, supported only by template version 2. The optional `overrides` object stores supported style adjustments. The 32–1024 pixel output range is validated; the lab offers four standard sizes. Width/height are geometry scales, and wear affects wood-grain detail. The renderer draws only generated code commands; the benchmark images are not runtime assets. No caching yet; the host can retain a rendered canvas rather than render each frame.

## Test
Run `npm test` or `node --test tests/engine.test.js` (Node 22+ recommended). No npm install needed.
Optional browser smoke test: `python tests/browser-smoke.py` with Python Playwright and a working Chromium, while the server runs. Optional visual audits: `node tests/sprint2-audit.mjs` (current) and `node tests/visual-audit.mjs` (legacy) with Sharp available as a development-only dependency. The shipped engine and lab do not use Sharp or Playwright. See SPRINT_02.md for test results and limitations.

## Next step
Review [Sprint 2 comparison](benchmarks/sprint2/comparison.webp), [material studies](benchmarks/sprint2/material-studies.webp), and [directional lighting](benchmarks/sprint2/lighting.webp). See EngravingProject.md for the roadmap and SPRINT_02.md for the handoff. Next: finish browser validation, then begin the production commodity collection.
