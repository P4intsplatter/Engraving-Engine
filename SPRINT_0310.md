# Sprint 3.10 — Shaded-reference transfer

Engine 0.3.10-alpha.1 (still within the commodity proofing gate, not M4 modular families).

- New shaded tracer distinguishes foreground from border background by RGB distance, fills enclosed silhouettes, and captures bounded quantized luminance control meshes (24/40/48 detail, capped at 8192 total samples). No segmentation by shade or color region.
- Render seeded stipple ink from interpolated tone, with local transition emphasis and density/weight/contrast controls. Exterior contour remains a vector path; source image is not embedded. The field reproduces fixed-view tone, not actual depth. Very pale boundaries, complex backgrounds, and tiny details remain limitations.
- One asset selector, upload/trace/edit, Save path to library, Clear. Collapsible outline and JSON tools; save retains the browser draft and downloads canonical JSON. Clear affects working construction only. Remove tone switches selected components to material shading.
- Local-only SVG gradient definitions accepted. Legacy line-art tracing and recipe rendering unchanged.
- The loader recognizes the existing legacy Salt Pork and Placer Gold filenames if canonical names are absent. No copies are published; original paths preserved. No production artwork replaced.
- Tests: 38 Node tests including synthetic gradient/white-label fixture; Chromium checks extended to shaded SVG tracing, save/export, clear/undo and removal of tonal field. Optional synthetic diagnostic `tests/shaded-audit.mjs` generates a side-by-side proof (requires sharp).
