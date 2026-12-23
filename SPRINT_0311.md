# Sprint 3.11 — Composable tracing and precision editing

## Workflow
- Select **Add layer**, trace shaded artwork, then trace line art or silhouette. Subsequent line/silhouette components default to Outline only, drawn over the existing stipple without fill. The first line/silhouette trace on an empty construction retains material shading. Individual layer types can be changed, reordered, deleted, or undone. Replace construction explicitly resets all layers and contours.
- Select **Move object** and drag the desired component. Multi-selected components move as a group; outer vertices, cutouts and local tonal control fields travel together. Movement stays within the 256-unit plate and records one undo step.
- Select **2.5× zoom** to magnify around the selected point or group. Select **Pan** and drag the view; return to **Edit points** or **Move object** without changing the underlying artwork.

## Compatibility
Optional component `inkOnly: true` is additive in schema 2. Older recipes without it generate the same commands. New outline-layer recipes require this engine revision. Existing authored data and reference images remain untouched. No source bitmap is embedded in a recipe.

## Verification
- Unit coverage: layered stippling retains original drawing stream; new layer adds only a stroke; group translation carries holes and tonal fields, honors bounds, retains validation.
- Chromium smoke coverage: additive traces, layer type switching, undo, whole-component movement, zoom/pan and zoomed point editing, plus prior studio and catalog flows.
- Owner proofing: canned peaches and reusable weighing-pan components remain quality-gate examples. Line-art tracing still requires detectable closed boundaries; weak or open outlines may require manual editing.
