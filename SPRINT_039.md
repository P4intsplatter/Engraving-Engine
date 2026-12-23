# Sprint 3.9 — Commodity path library

Engine 0.3.9-alpha.1. Fixes the distinction between selecting a good and labeling the currently open construction.

- Commodity navigation opens the latest local draft for that ID, otherwise loads its canonical published path from `data/<commodity_id>.json`, otherwise creates a clearly labeled blank. Network/validation faults preserve the current construction instead of silently returning blank.
- Separate Assign current art to commodity selector changes metadata without losing geometry. Opening another recipe clears the stale reference underlay and warns before switching away from unsaved edits.
- Save browser draft persists named recipes locally; Save path to library downloads the stable ID filename and saves a named browser draft when possible. The browser does not write directly to the public repository. Local drafts take precedence; Load repository path explicitly opens the published candidate.
- Root data/ and references/ conventions documented. The user's actual recipe files were not visible on the public repository branch at implementation time; no placeholder recipe marked as approved and no artwork replaced. No source image embedded.
- 36 local Node tests passed. Chromium smoke coverage includes saved-draft reload, published-path lookup, missing-path blank, explicit repository lookup, and canonical export naming. Existing rendering and legacy compatibility tests preserved.
