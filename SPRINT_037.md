# Sprint 3.7 — Reference Studio

Engine 0.3.7-alpha.1. The user identified malformed picks/shovels and proposed reference outlines, including for placer gold.

## Delivered
- Separate reference authoring UI: import a temporary image underlay, trace silhouettes or enclosed regions, draw/edit closed polygons and interior cutouts, reorder layers, assign materials, set relief and mark axis, inspect wireframe and engraving, export/reimport JSON.
- Data-only schema 2; bounded to 32 components, 128 vertices per ring, 8 cutouts/component, 2048 total vertices. No embedded source images, external URLs or executable expressions. Unsupported SVG elements are rejected and unsafe attributes removed before rasterization.
- Fixed-view material-aware shading, stable clip boundaries under lighting, seeded hatch/stipple generation, original crossed hand tools and gold pan presets.
- Development-only proof: benchmarks/reference-studio.webp (wireframe and engraving). These are demonstration recipes, not approved production replacements.
- Existing schema 1 templates and host integration unchanged. Actual game untouched.

## Verification
- Unit tests: deterministic reference commands, geometry and cutout validation, concave/convex response and binary raster tracing; legacy command hash regressions.
- Browser smoke test extended for reference upload, both trace modes, manual construction and cutouts, undo, validation, export, mobile layout and repeatable raster output at four sizes.
- Browser CI results to be recorded after publishing.

## Next
User visual approval on real outlines; improve curved edge editing and material fidelity as needed. Evaluate the deferred catalog items individually before proceeding to modular illustration families. Automatic tracing is a starting point; manual correction is necessary for overlaps, open contours and complex silhouettes. Relief is not full 3D.
