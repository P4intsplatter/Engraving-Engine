# Engraving Engine — Sprint I
Version 0.1.0-alpha.1 · Standalone Dust to Dollars subsystem.

## Run
Extract the archive, open a terminal **inside engraving-engine**, and run:
```sh
python3 -m http.server 8000
```
On Windows, use `py -m http.server 8000` if Python is installed under the Python Launcher. Open **http://localhost:8000/** in your browser. No npm installation, build step, internet access, or framework is needed. The HTML uses native modules, so serve it rather than double-clicking it.

Select one of the four specimens and adjust the recipe. Export a PNG or compact JSON from the preview. The JSON editor is editable: apply valid JSON to reproduce an illustration. The transparent option leaves the background clear; filled paper-colored object surfaces retain opaque negative-space ink treatment.

## Source
- `src/engine.js`: public render and command-generation API.
- `src/core/`: normalized JSON recipes, styles, independent component seeds, drawing command model.
- `src/primitives/marks.js`: shared hatch, crosshatch, stipple, taper and clipping tools.
- `src/templates/objects.js`: four initial original templates.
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
`generateCommands(recipe, options)` produces serializable drawing commands without requiring a DOM. It validates recipe and options even if imported from a saved JSON file. Recipe schema/template versions are both 1. The optional `overrides` object stores supported style adjustments. The 32–1024 pixel output range is validated; the lab offers four standard sizes. Width/height are geometry scales, and wear affects wood-grain detail. No caching yet; the host can retain a rendered canvas rather than render each frame.

## Test
Run `npm test` or `node --test tests/engine.test.js` (Node 22+ recommended). No npm install needed.
Optional browser smoke test: `python tests/browser-smoke.py` with Python Playwright and a working Chromium, while the server runs. Optional visual audit: `node tests/visual-audit.mjs` with Sharp available as a development-only dependency. The shipped engine and lab do not use Sharp or Playwright. See SPRINT_01.md for test limitations.

## Next step
Review benchmarks/contact-sheet.png before extending the artwork collection. See EngravingProject.md for the full roadmap and SPRINT_01.md for the handoff.
