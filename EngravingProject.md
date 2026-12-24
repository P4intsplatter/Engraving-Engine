# Engraving Engine — Project Specification

**Parent project:** Dust to Dollars (D2D)  
**Document version:** 2.0  
**Status:** G0 artistic direction approved; G1 initial commodity workflow implemented for owner trial, not production deployment.  
**Scope:** Standalone, reference-to-engraving asset production studio, with a preserved procedural illustration engine for useful dynamic art.  
**Implementation baseline:** 0.3.11-alpha.1 / Sprint 3.11.  
**Supersedes:** [Project specification 1.7](EngravingProject-v1.7.md), which remains the historical record and technical reference for existing procedural work.

## 1. Purpose and priorities

Dust to Dollars needs a large, visually coherent library of original illustrations that evoke American engravings and illustrated trade catalogs of the 1870s. The engine is a means to develop the game, not a separate drawing application that demands extensive hand authoring.

> Provide a reference. Interpret its subject. Reimagine it as a historically appropriate engraving. Export approved game-ready artwork with minimal human intervention.

The owner acts as art director: select a source, optionally give artistic direction, review results, and approve. The generative artist handles visual interpretation. Conventional software handles repeatable processing, asset identity, storage, review, and delivery.

### 1.1 Priority order

1. Historically coherent, appealing, recognizable artwork at its actual game display size.
2. Minimal owner interaction and short reference-to-approved-asset time.
3. A reusable style and consistent asset-production process across many kinds of imagery.
4. Reliable, compact, offline game assets and a safe promotion process.
5. Dynamic procedural generation only when the simulation genuinely benefits from it.

The old principle of storing recipes instead of illustrations is no longer a universal requirement. Approved raster images are first-class production assets. Store provenance and generation instructions alongside them, not in place of them. Reproducibility means retrieving the exact approved master and deterministically deriving its outputs, not reproducing an AI image from a prompt.

### 1.2 Two complementary production paths

| Path | Intended use | Output |
| --- | --- | --- |
| Generative (default) | Fixed commodity illustrations, livestock, tools, buildings, portraits, scenes, signage | Approved, optimized image files |
| Procedural (preserved) | Objects and environments whose meaningful game-state changes justify algorithmic variants, and existing usable templates | Existing versioned JSON recipes and rendered images |

Evaluate procedural art on demonstrated game need, quality, and cost. Do not rebuild a good fixed asset procedurally just to avoid storing pixels.

### 1.3 Non-goals

- Building a general-purpose drawing application, another path editor, or a full 3D engine.
- Recreating the internal architecture of an image model, training a custom diffusion model, or introducing segmentation, ControlNet, LoRA or vectorization before a real bottleneck justifies them.
- Exact replication of a particular existing published illustration or use of unclear-rights assets.
- Requiring AI, a subscription, network connectivity, model weights, or a generation service at game runtime.
- Automatically authorizing API usage, authentication, billing, publishing or deployment to the game.
- Editing the existing procedural implementation simply to make it conform to this new workflow.

## 2. System architecture and boundaries

```text
                                 Versioned aesthetic profile
                                + approved style references
                                             |
Reference / asset ID ---> Generation request packet <--- optional owner direction
                                   |
                     ChatGPT-assisted generation (MVP)
                       or future supported provider
                                   |
                      Import candidate/master image
                                   |
                  Deterministic post-processing (local)
                   crop / normalize / mask / resize
                                   |
                      Approval gallery and variants
                                   |
                Approved manifest + immutable master
                     + game-ready derivative files
                                   |
                   Explicit export / GitHub review
                                   |
                    Dust to Dollars asset resolver

Existing procedural engine ---------------------> optional approved dynamic art
Legacy game SVG / image -------------------------> safe fallback
```

The engine owns the asset workflow, not the economy, map, save files, or other simulation state. AI generation occurs only during development. Generative results never automatically replace a production image. The studio must continue to work with existing files when ChatGPT is unavailable.

Start with the existing vanilla JavaScript / native ES modules / Canvas / static HTTP server approach. No mandatory framework, bundler, backend, or runtime service should be introduced for the first slice. A narrowly scoped build-time utility or optional local dependency may be proposed only to address a measured limitation (e.g. safe background extraction or image encoding). Preserve the existing no-install run path for the legacy lab.

## 3. Generation workflow

### 3.1 Smallest useful owner experience

1. Choose an existing asset ID or create a development-only asset entry; upload/select a subject reference.
2. Use the default D2D profile and matching asset-type preset. Provide optional short direction; no path tracing, point editing, or material assignments required.
3. Generate a request packet (copyable prompt, named references, asset ID, profile versions, expected framing and output). Open/use ChatGPT and attach the indicated images. Ask for a new original engraving using the supplied subject and style guidance; request revisions conversationally if needed.
4. Paste the copied generated image or upload the selected file into the studio against its request ID. Preserve the exact imported master bytes (clipboard images may be re-encoded by the browser). Import may also accept a previously generated image without a request; record unknown provenance as unknown rather than inventing it.
5. Run automatic preparation. Show the reference, raw candidate, processed image, and actual-size game preview. Permit concise refinement requests or limited post-processing adjustments.
6. Approve the candidate, export the versioned master, manifest update and derivative files; commit/review explicitly. Rejections remain development-only; neither candidate import nor preview changes shipped artwork.

The first implementation uses a manual generation/import boundary because it is available, testable, and has no additional integration or API cost requirement. Optimize for one short copy/attach/import loop rather than many editor actions. Where a supported ChatGPT assistant or connector can read authorized references and return/save images, it may assist in this boundary; do not assume that a static web app may call ChatGPT directly.

### 3.2 Request contents and artistic control

A request packet is data, not executable code. It should include:
- Stable request ID, asset ID, revision/attempt ID, chosen profile and asset-type preset versions.
- One or more subject references and a separate list of rights-cleared style references; filenames/identifiers and intended roles must be visible. Prefer original sources, sketches, flat vectors or low-resolution images of sufficient recognizability.
- A fully assembled, editable prompt capturing the period, medium, ink, line and tonal conventions, preservation constraints, subject, framing, exclusions and owner direction.
- Reference fidelity as three understandable choices: **faithful** (preserve silhouette, count, placement and proportions), **interpreted** (retain identity and composition while improving form), **creative** (period-plausible detail/composition changes allowed). Default: interpreted. A request must not claim geometry locking or precise numeric adherence when the provider cannot guarantee it.
- Intended output role (isolated inventory icon, catalog plate, portrait, scene), dimensions/aspect ratio, transparency intent and essential text, if any.

The generator may infer materials, form, lighting and details rather than merely shade the source. Do not introduce extra animals, tools, logos, label text or props unless the asset brief permits them. For the peaches proof, the label motifs and tin identity are essential; elaborate Victorian typography is optional and should be checked for legibility and anachronisms. For the cattle proof, preserve the number of animals and stance relationship unless instructed otherwise. Added landscape is suitable for a plate, not necessarily an inventory icon.

### 3.3 Provider and cost policy

**Preferred now:** the owner's existing ChatGPT account, using normal supported image-generation and editing features. GPT-6.2 Sol or another available capable model can assist with subject interpretation and art direction, while ChatGPT's image tool produces the illustration. Generation is subject to the account's feature availability and usage limits; it is not unlimited. Model choice must remain replaceable.

**Important boundary:** ChatGPT account access is not an API key. OpenAI API billing is separate from ChatGPT billing. Do not infer that a subscription permits programmatic generation for a custom application. Direct subscription-backed integration is an investigation, not an implemented capability or guaranteed entitlement. Consult current provider documentation and verify eligibility, image input/output support, usage accounting, authorization scope and terms before proposing any such feature.

- MVP: an explicit manual provider adapter that prepares requests and imports returned files; no AI network calls.
- Possible next step: documented supported ChatGPT integration, only if eligible and demonstrably useful. No scraping private endpoints, session/cookie reuse, credential collection, browser-session hijacking or unofficial authentication workarounds.
- Optional later: official paid API provider, or local image-generation model, only after owner approval and a bounded proof of need. Never activate billing, add payment details, purchase credits, upgrade subscriptions, or incur additional charges without explicit approval. Stop gracefully at limits; no automatic paid fallback.
- If an API is approved in the future, isolate credentials in a trusted backend/local service using supported authentication; never place secrets in frontend code, public GitHub files, manifests, prompts, logs or exports. Use explicit job consent, provider/model identification, limits, cancellation and a hard spend cap where supported. No unattended generation by default.
- No provider-specific dependencies in game runtime. Preserve the manual path even if another provider is added.

Official references (recheck before implementation):
- [Images in ChatGPT](https://help.openai.com/en/articles/11084440-images-in-chatgpt)
- [ChatGPT Plus, including features and usage limits](https://help.openai.com/en/articles/6950777-what-is-chatgpt-plus)
- [Managing ChatGPT and API billing](https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform)

## 4. Persistent Dust to Dollars style system

Style is a versioned artistic contract, not an arbitrary per-image prompt. Keep a baseline profile and small role-specific overrides. Updating a profile creates a new version; already approved assets are not silently regenerated.

### 4.1 Baseline: D2D 1870s engraving (v1.0 art direction)

- Era: American West and trade culture circa the 1870s; period-plausible forms, materials, packaging and clothing appropriate to the depicted subject.
- Medium: nineteenth-century wood engraving and fine line engraving. Crisp ink marks, tapered contours, parallel and form-following hatching, crosshatching in deep shadows, stipple where appropriate, restrained solid blacks and controlled negative space. No smooth airbrushed gradients, modern vector flat-color aesthetic, photorealistic rendering, distressed filter alone, modern product graphics, or excessive ornament.
- Tone: black or dark neutral ink and light negative space, with strong separation of important edges at small sizes. Subtle variation from hand-cut marks is welcome. Do not bake yellowed paper, faux stains, heavy noise, borders or vignettes into transparent production icons; optional paper presentation is a derivative for plates only.
- Composition: clearly recognizable silhouette, balanced proportions, intentional ground shadow where appropriate, sufficient edge margin, no text or detached decoration unless requested.
- Preservation: recognizable subject first; line-making and historical material interpretation second. Do not make every commodity look identical merely to share a style.
- Output: preferably clean light background (or actual transparency when available), sufficient detail at a native master resolution, single centered subject for commodities. Game background is supplied by the host; contrast must be verified on it.

### 4.2 Asset-type presets

| Preset | Distinctive requirements |
| --- | --- |
| Commodity / inventory | Bold readable outline, simplified details, isolated centered subject, minimal ground shadow and sensible negative space; 40 px game display is a real gate |
| Livestock / organic | Anatomically credible silhouettes, contour lines that express volume and texture; preserve subject count and stance; background only for plate use |
| Buildings / machinery / wagons | Coherent perspective, historically plausible proportions and materials, structural clarity, no impossible attachments |
| Portrait | Identity, age, facial structure, plausible clothing; restrained facial stipple and hatching; likeness only when authorized |
| Newspaper / scene / landscape | Deliberate depth, selective contrast, interrupted/asynchronous hatch groups and implied detail; preserve raster tones, no vectorization or forced transparent icon framing |

**Owner decision (G0, 2026-12-23):** preserve the approved moderately bold Victorian trade-catalog commodity aesthetic, use more detailed illustrated-newspaper wood engraving for the majority of larger player-facing artwork, and reserve fine-line engraving for selected portraits (e.g. poker characters and prospective NPCs). There is no separate agricultural style. Asset types select a role by intended use, not merely subject. See the [v1.0 profile records](profiles/README.md) and [G0 benchmark evidence](benchmarks/g0/README.md). Commodity aesthetic is approved, not individual production files; large newspaper and portrait visual proofs remain pending. Implement the commodity production loop first. Exact ink color, paper presentation, line weight and reference set are owner-approved decisions, not fixed by an AI provider.

### 4.3 Reference and profile records

Proposed JSON profile records include schemaVersion, profileId, profileVersion, parent/version if applicable, prompt/style clauses, preservation/exclusion clauses, default framing, size/processing targets, and style-reference IDs. Keep the effective prompt and exact applied profile versions in each asset record. Maintain a small curated collection of public-domain, licensed or owner-created references representing the desired markmaking across manufactured goods, animals and scenery. Record creator/source, rights status, attribution where needed and intended use; do not commit source images to a public repository without permission to distribute them. Style examples supplied in conversation are benchmarks for review, not automatically rights-cleared repository assets.

## 5. Automated post-processing

Post-processing is conventional software and should not require another generative call. Operate non-destructively from the original imported master. Record settings and algorithm version so repeat runs on the same master are consistent within the supported implementation; do not promise byte-identical Canvas output across browsers.

1. **Import and validation:** decoded raster dimensions, MIME/magic signature, file-size and pixel bounds, valid asset/request ID; support PNG, JPEG, WebP; rasterize safe reference SVG only if needed. Reject executable/untrusted SVG, oversized or invalid images. Keep the original bytes. Strip unnecessary metadata from exported derivatives.
2. **Normalize:** use luminance/contrast and a controlled ink palette. Preserve thin strokes and meaningful whites. Allow an optional hard monochrome treatment, but avoid universal thresholding that destroys fine hatch lines or creates black blobs at icon scale. Moderate antialiasing is legitimate.
3. **Background:** use genuine alpha when supplied. For a uniform light backdrop, remove only confidently identified exterior background and edge halos; preserve enclosed light regions, white objects, and intended negative space. Never blindly turn all light pixels transparent. On complex/ambiguous backgrounds retain the unchanged master, flag review, and request a better generation or use the plate format. An optional simple mask correction is permitted as a fallback, not routine owner labor.
4. **Framing:** detect foreground bounds with alpha/mask, crop with consistent safe padding, preserve aspect ratio, center according to asset-role policy; never stretch. Flag clipping or detached background artifacts.
5. **Derivatives:** build a transparent commodity PNG at 80 × 80 (initial backing image for 40 px inventory display) and optional 128/256 px review/catalog derivatives from the processed master; keep native-resolution master and optionally generate an explicitly paper-backed presentation copy. Validate format, dimensions, alpha and decode after export. Compare PNG versus WebP where useful; only change format/size based on visual and bandwidth tests and host support.
6. **Review:** exact 40 px and 80 px preview on light game paper and a contrasting background, with larger comparison for linework. Do not upscale tiny references as a substitute for a high-quality newly generated master.

Use settings with meaningful names and presets, collapsed by default: background treatment, padding, contrast and role. No routine control over vertices, hatching count, light angle, or procedural parameters.

## 6. Asset library, provenance and lifecycle

### 6.1 Proposed repository layout

Create directories only when a working slice needs them. Existing locations, procedural data and tests stay in place; no forced moves.

```text
Engraving-Engine/
  EngravingProject.md             # this specification
  EngravingProject-v1.7.md        # archived procedural roadmap
  README.md
  index.html                     # landing redirect; legacy commodity deep links supported
  procedural-lab.html            # preserved procedural lab
  reference-studio.html           # preserved advanced editor
  engraving-studio.html           # production studio
  profiles/                       # versioned baseline + type overrides
  references/                     # existing references; curated new references
  manifests/assets.json           # proposed approved assets registry
  assets/masters/<asset-id>/<revision>.<ext>
  assets/commodities/<asset-id>.png
  assets/...                      # other approved role-specific outputs later
  src/                           # existing implementation remains
    generation/                  # request format, import boundary (planned)
    processing/                  # local image preparation (planned)
    integration/                 # existing host adapter + future asset resolver
  data/                          # existing procedural recipe library remains
  tests/                         # legacy regression + new production workflow tests
```

Working candidates, transient files and unnecessarily large reference sources should be local/draft-only unless explicitly selected for a rights-cleared development archive. Keep masters and generation data in an authoring archive appropriate to storage and rights; export only approved derivatives and compact runtime index to the game. Track actual bytes and review repository growth before adopting large-file storage. Git history and revision IDs preserve rollback.

### 6.2 Record contract (proposed field names)

Manifest schema version 1 is independent from existing procedural recipe schemas. Each record has:
- Unique stable asset ID (same host commodity ID where one exists), asset type, label and lifecycle status.
- Candidate/revision ID and request ID; source and style-reference identifiers, rights and attribution records; profile ID/version, preset ID/version, full effective prompt, owner direction and fidelity.
- Provider and model if known (e.g. ChatGPT image tool via manual import; unspecified model is valid), attempt history and generation date when known. Do not fabricate seeds or infer unsupported provider metadata.
- Master path, file hash and dimensions; processing algorithm/version/settings; derivative paths, dimensions, formats and hashes.
- Review decision, decision timestamp, review notes and approved-revision pointer; optional fallback/legacy path and reason for deferral.

Keep development candidate metadata separate from the published manifest or use explicit status filtering; published runtime index must only resolve approved, valid derivatives. Fail validation on missing files, duplicate IDs, unsafe relative paths, inconsistent hashes or unknown schema versions. The manifest and corresponding files must be promoted together in one reviewed export/commit; an approval record cannot point to a nonexistent derivative.

### 6.3 Lifecycle

`reference-ready → request-ready → candidate → processed → approved → exported`

Revision/rejection returns to candidate generation or reprocessing. Deferred and rejected artwork is marked explicitly. Approval is a deliberate action separate from export. Reprocessing or changing a generation request produces a revision and must be reapproved before promotion. Keep current approved version visible when testing a replacement. Do not delete existing fallbacks until the owner has accepted a replacement and rollback is verified.

Initial browser persistence is best-effort local draft storage plus portable import/export; do not claim browser local storage is a durable asset archive. Export the complete required package as a folder/download (or simple archive if justified), then explicitly move/commit to GitHub. A static page does not silently publish files or write to the repository. No authentication is needed for this manual path.

## 7. Studio and integration

### 7.1 Main production UI (planned)

Keep one compact primary workspace: asset selector and status; source and style references; role/profile/fidelity; optional artistic instruction; copy request; import result; reference/raw/processed comparison; Regenerate/Refine request; Approve and Export. The current procedural lab, reference studio, and catalog-review gallery remain useful advanced/compatibility tools. Do not rebuild their features in the new UI.

Process files locally; show useful validation errors, progress and clear retry instructions. Avoid requiring remote credentials or complex editing. At batch scale, queue named asset requests, import multiple corresponding candidates without ambiguous assignment, review a contact sheet, and allow individual approval/deferral. Batch management is not permission for unattended generation or approval.

### 7.2 Host contract (planned)

Existing game calls `ART.good(id)` and the existing `makeGoodsArtResolver` adapter are the seam. Preserve their current behavior until the approved-asset resolver is ready. Prefer a validated approved image for the exact ID; otherwise use the currently configured known-safe legacy/procedural fallback. Keep the existing six explicitly deferred commodity fallbacks until the owner approves replacements. Missing or invalid assets must not break the game; check at export/build time, and retain error handling/fallback on image-load failure. The host should consume only a generated static runtime index and files, without depending on authoring images, prompt data, credentials, generation code or network APIs.

This repository does not directly deploy to Dust to Dollars. Integration is a separate explicit owner-reviewed change to the game. Check actual inventory and market display before shipping.

## 8. Roadmap — generations-first

The old M0–M3.11 implementation and tests remain intact and are documented in the archived v1.7 specification. Old M4–M7 are suspended; they no longer gate progress on production art. Use the following milestones in order. Each must record measurements, examples, open defects and owner decisions. Prefer a narrow working vertical slice over scaffolding a full system.

### G0 — Prove the workflow and style (next immediate task)

- Create the first explicit D2D profile and small rights-cleared reference set.
- Use the existing ChatGPT account manually to generate a small proof set: canned peaches and cornmeal, then whiskey/barrel, cattle, wagon or building for generality. Use sources of mixed quality, including a flat illustration and low-resolution reference. Reuse approved previously generated examples where rights/provenance allow.
- Compare outputs at native resolution and 40/80 px for inventory. Check faithful identity, historically plausible details, line language, opacity/contrast and actual game readability.
- Record owner actions, active time, generation attempts, known failures, profile version, master size and proposed processing. No assumption that the external model followed a specific neural architecture.

**Gate:** at least three approved or explicitly deferred commodity proofs (with reasons); confirm the owner accepts the aesthetic, degree of reinterpretation and manual ChatGPT handoff. Do not claim this proof has been completed by updating documentation.

### G1 — Manual-assisted production vertical slice

- Build the smallest request builder/import/post-processing/review/export loop for one real commodity, then repeat on the G0 set.
- Profile/reference selection, asset ID, request packet, portable import, native master, automatic cleanup, 40/80 px preview, approval, explicit export, manifests; local operation with no AI network calls.
- Recover from unsupported files, ambiguous backgrounds, mismatched IDs and failed processing. Preserve originals and existing assets.
- Add tests for data validation, repeatable transforms, dimensions, safe paths, alpha/mask behavior, approval gating, incomplete export and legacy regression; add browser smoke test.

**Gate:** owner completes the production loop without tracing or geometry editing. Approved artifacts survive reload/import, only approved derivatives appear in an export, and existing `npm test` remains passing. Measure actual time and attempt targets (§9).

### G2 — Make the commodity library production-ready

- Inventory the 20 existing host IDs from `src/templates/commodities/catalog.js`; do not invent new economic goods. Prioritize the six deferred IDs and other weak art (including canned peaches) rather than replacing visually successful procedural assets unnecessarily.
- Current six deferred procedural IDs: `cornmeal`, `dried_beans`, `coffee_beans`, `salt_pork`, `gold_dust`, `picks_shovels`. Review each through the generative path; existing SVG fallback remains until acceptance.
- Queue and batch import named work; add review contact sheet and current-vs-candidate comparison. Approve, retain existing art, or explicitly defer every one of the 20 goods.
- Prove delivery package and static resolver with fallback, test actual market/inventory display and measure compressed asset bytes; no game deployment without approval.

**Gate:** catalog has explicit owner review disposition for all 20; every promoted image is readable at 40 px, its 80 px backing file is valid, and rollback/fallback works. No requirement that all goods be new generated raster art if existing art is superior.

### G3 — Evaluate optional direct generation

Only after G1 works and a measured bottleneck justifies it.
- Investigate documented, supported subscription-backed integration first. Verify actual eligibility and image workflow; if unavailable, keep manual import. Do not build a bespoke login workaround.
- If the owner explicitly authorizes a paid API or local provider, prototype behind the same request/import contract with bounded cost, explicit job invocation and no silent fallback. Compare quality, owner time, latency and cost against manual ChatGPT.
- Add provider-specific implementation only when proven valuable and approved. If no provider improves cost/time sufficiently, skip G3.

### G4 — Broaden the art library

Add other roles according to actual game needs (livestock, wagons, buildings, landscapes, portraits). Reuse stable profiles, output roles, review and provenance. Each category starts with a small reference-based proof and owner acceptance. Only revisit procedural modules for demonstrated state-dependent variation, with an independent scope and acceptance gate. Do not resume the old M4–M7 roadmap automatically.

## 9. Measurement and acceptance

Suggested initial production targets, to be adjusted from recorded trials rather than represented as achieved:
- No routine tracing/editing. Median active owner time ≤ 2 minutes per straightforward commodity, excluding generation wait and initial reference gathering. Report exceptions and both end-to-end duration and active time.
- Candidate approved within three generation attempts for most straightforward assets. Record actual distribution, deferrals, and why attempts failed. Quality is not waived by time or attempt targets.
- Readable and identifiable at the real 40 px display with 80 px backing; consistent visual language across the group. Larger plates are evaluated at their intended use size.
- Measure native master and game derivative bytes, sum actual exported library size, processing/preview time, and compare with existing artwork. Do not optimize byte size at unacceptable visual cost.
- Every approved derivative links to a preserved master, profile/request, processing settings and owner decision. Deterministic processing and asset retention, not deterministic AI generation.
- No unauthorized extra charges, credentials in the repository, automatic production promotion, runtime AI dependency, or changes in existing recipe render behavior.

Human review checklist: subject identity/count/orientation, plausible material/period details, line style and tonal separation, intended text spelling if any, absence of invented distracting details or logos, safe cropping, valid alpha or intended backdrop, small-size readability and consistency with peers. Any significant issue means revise or explicitly defer. Automated tests cannot by themselves establish artistic quality.

## 10. Development discipline and handoff

- Work in small, reviewed increments. The current 0.3.11-alpha.1 implementation remains supported; specification 2.0 is a planning document, not a software version bump.
- Keep the old tests, recipe schemas/versions, rendering API, generated commands, fallback dispositions, data library and lab usable. Run legacy regression tests for future code changes.
- Preserve working assets. Prefer a new narrowly scoped production studio to refactoring the existing editor; only extract shared modules once real use proves the need.
- Rights-clear any reference, output and bundled font/ornament before public distribution. Do not store private source data or account credentials. The public GitHub repository is an explicit distribution destination, not temporary storage for all inputs.
- At each milestone record version, actual implementation, proof images, owner actions/time, generation attempts, size/performance measurements, regression results, known defects, approved/deferred assets, cost and next task.

**Immediate next action:** Trial [G1 Engraving Studio](engraving-studio.html) with an individual canned-peaches master. Continue the carried-forward G0 production checks in this workflow. See [G0 evidence](benchmarks/g0/README.md) and [G1 handoff](G1_HANDOFF.md). No authentication or paid provider work until the workflow is proven and the owner explicitly authorizes it.

### G0/G1 decision addendum

Owner-approved newspaper style profile 1.1 emphasizes selective narrative detail and engraver's economy, including intentionally asynchronous, interrupted groups of marks. Preserve newspaper-level scene artwork as grayscale raster; do not apply vector conversion or binary thresholding (the [compiler comparison](benchmarks/g0/README.md) demonstrated loss of important tonal detail). Do not make stronger contrast the universal default. Commodity vector compilation is exploratory only. The initial production UI implements commodity request/import, local gentle grayscale preparation, 40/80/256 px review, explicit acceptance and ZIP export. G1.2 adds clipboard image import/copy, one-click visual acceptance into a tab-local batch, explicit replacement/removal, and combined ZIP export. The owner vets sources beforehand; source rights metadata remains unspecified when no note is supplied and does not imply license verification. It is not a complete G1 exit: durable draft re-import, browser smoke test, owner trial, and production library promotion remain pending. No provider integration or paid invocation.
