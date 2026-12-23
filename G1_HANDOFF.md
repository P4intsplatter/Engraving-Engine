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
