# Sprint 3.8 — Commodity proofing workflow

Engine 0.3.8-alpha.1. Implements the three owner requests while retaining the existing catalog acceptance gate.

- Component checkboxes, Select all and Clear selection; multi-selected material and surface fields support mixed values and update the group atomically. Geometry editing, names and layer ordering remain single-component.
- Commodity selector (all 20 stable host IDs), title, New blank, named recipe storage/load/remove in localStorage, descriptive export filenames. Saved copies are local and require explicit JSON export for backup/review. The production defaults are untouched.
- Trace pure outer outline uses the uploaded reference silhouette rather than enclosed white regions. Independent stroke-only polygons are drawn last with no fill or material shading; optional morphological gap closing (0–3 pixels on the normalized 256px raster) is available. Existing interior construction remains unchanged. Remove or retrace independently; undo supported.
- Active manual drawing mode highlights its initiating button and shows vertex count.
- Schema 2 gains optional title, commodityId and contours. Older recipes render identically; new fields require the updated engine. Only numeric geometry and metadata are stored.
- Tests: 34 Node tests passed locally; added checks for metadata roundtrip, outline-only command behavior, gap closing and the existing compatibility suite. Browser smoke expanded for multi-select, save/reload, contour independence and download names. Browser CI is separate.

Limitations: gap closing can bridge nearby narrow separations, so adjust the radius to the reference. Exterior tracing cannot reconstruct missing interior edges. Browser-local saves are not synced or deployed. User visual review remains required; no production commodity approved or replaced by this sprint.
