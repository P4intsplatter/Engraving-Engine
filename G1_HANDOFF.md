# G1 — initial commodity production studio

**Owner direction:** Move forward after the G0 newspaper/commodity style proof and compiler experiment. Keep newspaper scenes raster-only; retain grayscale fine and coarse tonal relations. No hard threshold or automatic contrast boost in production.

## Run and trial

Serve the repo using the existing `python3 -m http.server 8000` (or `py -m http.server 8000`) command. Open [engraving-studio.html](engraving-studio.html). The studio also works under a GitHub Pages HTTPS origin. Clipboard and Web Crypto require a secure context (localhost or HTTPS).

1. Select a commodity (starts with canned peaches) and use its repository reference or upload a PNG/JPEG/WebP reference. Known source files for canned peaches, cornmeal, hard tack, coffee and beans are offered by default.
2. Select fidelity, add optional direction, prepare a generation request, copy the compiled prompt. Attach the subject and approved benchmark in ChatGPT using your normal account.
3. Import the selected generated image. Compare the raw candidate and 40/80px on paper/dark background, and 256px review.
4. The studio preserves grayscale, applies a conservative exterior-only flood fill when nearly the entire border is white, retains enclosed highlights, fits aspect ratio with safe padding. Inspect warnings; pale edges or ambiguous backdrops may need another generation or manual retention. No new visual model is called by the app.
5. Add a rights/provenance note and approve the exact candidate/output. Export ZIP: original master bytes, 80px PNG, request and manifest including SHA-256. Export is local and explicit. Inspect and commit manually; no game deployment or automatic replacement.

## Tests and known limits

- Nine new Node unit tests passed in the working environment; module syntax checked. Run `npm test` to include existing engine tests and new production tests.
- Browser smoke and owner trial not performed here (local Chromium binary unavailable in the working environment). Existing engine code unchanged; its test suite was not available in this partial working copy.
- The first slice is deliberately session-only. Save request JSON and approved ZIP before closing; no persistent draft library, resume/import of previous packages, batch queue, newspaper UI export, game resolver modification or AI API integration yet.
- Source files are referenced by filename/hash, not included automatically; rights/provenance is a user-supplied note, not independently verified. Candidate decode validates signature/byte limit and checks decoded pixel count after decoding; not a hardened upload server. Source/image bounds and background behavior need owner visual verification.
- The compiler is a separately preserved exploratory proof. Newspaper-level scenes must remain raster. No vectorization in the G1 UI.

## Next trial

Generate a single canned-peaches master using the request builder, import and explicitly approve or defer. Record active time, generation attempts, output quality and compressed file sizes. Repeat with cornmeal and hard tack. Address only workflow bottlenecks observed in trial; complete draft re-import and smoke tests before G1 exit. No authorization for additional fees.


## G1.1 owner trial refinements

The owner compared ChatGPT and Gemini on canned peaches and cornmeal; neither model consistently won. Gemini peaches were rougher and less mechanically uniform; ChatGPT cornmeal was a more substantive interpretation of the changed sack reference. Do not overfit to a specific provider. Active commodity profile 1.1 adds engraver's economy and rejects mechanical grids, repeated radial hatching and pattern fills while avoiding artificial distress.

The studio now records provider (ChatGPT / Gemini / Other) and optional model/details; these identify provenance and do not change the stylistic prompt. Modes are **Reinterpret** (default), **Restore** (preserve existing engraved marks, repair only defects), **Reimagine** (more composition freedom) and **Use reference directly** (original source bytes become master, no generation prompt). Direct use still requires visual approval and a rights note, and yields a processed derivative rather than changing the original asset.

A separate optional alpha-island cleanup removes only small, distant disconnected components if a clear dominant subject exists. Nearby spill, shadows, diagonal connections and larger or ambiguous fragments are retained for review. Cleanup reports the number of components/pixels removed and can be disabled; it operates only when transparency exists after any exterior removal. This is not an arbitrary background segmentation model or fake-checkerboard remover. Thresholds are conservative, fixed for this initial trial; the original master stays intact. Approval is reset on changes. Profile 1.0 and prior recorded requests remain authoritative for earlier exports.

17 production unit tests pass (nine legacy tests plus eight G1.1 cases); studio syntax checked. Browser smoke remains pending, so review the actual 40/80 px output with both source examples before promoting. No provider API, billing or game deployment. No catalog assets are promoted by these edits.


## G1.2 owner workflow refinements

The owner vets reference rights before using the Studio. The repeated rights-note field and approval checkbox are removed. **Save to batch** is explicit visual acceptance of the currently reviewed output; sourceRights remains null if no note was supplied, with owner-vetted workflow recorded rather than asserting a license.

- Copy subject and benchmark images for pasting into a generator (secure clipboard API where supported). Copy generated images and paste directly in the candidate area via button or Ctrl/Cmd+V. Reference paste is also supported. File import/download remains available; browsers may re-encode clipboard images (the master records the exact imported bytes, not necessarily the original generator file).
- Save multiple distinct asset IDs in one tab, with thumbnails, count and explicit replace/remove/clear. Switching assets does not modify previously saved entries. Reprocessing is not automatically accepted: save again to replace. No individual ZIP or request download necessary.
- Download one batch ZIP: existing canonical master/derivative paths, per-asset manifest/request under metadata/<asset-id>/, and root manifest with asset index. The batch stays available to download again until cleared or the tab is refreshed/closed; an unload warning is shown for unsaved session state. No browser persistence or resume in this slice.
- No API, billing, public upload or automatic GitHub writes. Source licensing/attribution requirements still apply outside the Studio.
- 20 production unit tests pass. Browser testing pending if the local browser executable is unavailable.
