> **Archived specification (v1.7).** Superseded by [EngravingProject.md](EngravingProject.md) v2.0. The historical text below is retained unchanged, including its original status and roadmap.

# Engraving Engine — Project Specification

**Parent project:** Dust to Dollars  
**Document version:** 1.7  
**Status:** Planning specification; implementation not started  
**Scope:** Standalone procedural illustration engine for browser-based games

## 1. Vision

Develop a reusable, dependency-free JavaScript engine capable of producing original illustrations reminiscent of nineteenth-century engraved book plates, newspaper engravings, and woodcuts. The initial application is Dust to Dollars, a historical merchant simulation set in the American West.

The engine should generate artwork from compact, editable recipes rather than require a separate raster asset for every possible item, character, vehicle, or town. The illustrations should respond to simulation state, including regional differences, aging, wear, prosperity, and alternate historical outcomes.

> Define the geometry once. Generate the detail algorithmically. Store the recipe, not the illustration.

The reference aesthetic is fine historical engraving, especially the combination of facial stippling, curved contour hatching, varying stroke weights, and carefully controlled negative space. The goal is to reproduce the visual language, not to trace a particular historical illustration.

### Success means

- Attractive, recognizable artwork that belongs to a coherent historical visual style.
- Compact recipes and shared geometry that can produce many distinct illustrations.
- Repeatable generation: the same recipe produces the same drawing commands.
- Practical browser performance, with rendered illustrations cached rather than regenerated each frame.
- A standalone engine and laboratory that can operate without Dust to Dollars.
- Measurable savings in shipped artwork size where procedural generation is appropriate.

### Non-goals

- Replacing every existing image at any cost.
- Automatically converting arbitrary photographs into compact vector portraits.
- Creating a general-purpose drawing editor, 3D engine, or photorealistic renderer.
- Reproducing entire existing engravings from individual traced paths.
- Building a finished portrait generator before the fundamental marks and geometry are proven.

Fixed historical images are allowed when they are visually superior or simpler to ship. Any such assets must be appropriately licensed or public domain. They are separate from the procedural engine.

## 2. Architecture

### 2.1 System boundaries

```text
Dust to Dollars (or another host)
              |
       Illustration recipe
              |
      Engraving engine
              |
       Template registry
              |
  Geometry + composition + materials
              |
   Lighting / tonal / direction fields
              |
   Deterministic mark generation
              |
     Renderer-neutral drawing commands
              |
       +------+------+
       |             |
     Canvas          SVG (later)
       |             |
       +------+------+
              |
       Output / host cache
```

Dust to Dollars owns the economy, map, calendar, characters, commodities, and historical simulation. It translates relevant state into illustration recipes. The engine knows nothing about game rules and does not modify simulation state.

The laboratory is a separate consumer of the engine, not part of the engine itself. The same entry point must be usable by both the laboratory and the game.

### 2.2 Technology decisions

- Vanilla JavaScript, native ES modules, HTML, and CSS.
- No required third-party runtime dependencies, bundlers, or frameworks.
- Canvas 2D is the first production renderer. It is appropriate for dense stippling and hatching.
- Maintain a narrow renderer-neutral command model from the beginning: paths, fills, strokes, clipping, transforms, and groups. Use simple serializable path data; do not put Canvas-specific objects into recipes or geometry.
- Add SVG rendering only after the first Canvas-based production illustrations work. SVG is particularly useful for lightweight icons and scalable line illustrations; dense mark sets may result in large SVGs.
- Use a normalized design coordinate system, initially a 256 × 256 design space. Scale to the requested output dimensions without stretching the aspect ratio.
- Run locally from a static HTTP server; ES module imports should not be assumed to work under file://.
- Develop from a standalone repository or portable standalone directory before integrating with the parent game. Integration must not require rewriting the game engine.

### 2.3 Data flow

1. Validate and normalize the incoming illustration recipe.
2. Resolve its named template, material presets, and engraving profile.
3. Generate geometry, visible regions, and layer order.
4. Determine tone and local mark orientation for each region.
5. Generate ink marks with deterministic pseudo-random variation.
6. Render the commands at the requested resolution.
7. Return the output and diagnostics; optionally retain the rendered result in a bounded cache.

### 2.4 Proposed public API

The following is the intended contract, not a pre-existing implementation. Keep actual implementation smaller where possible.

```js
import { EngravingEngine } from "./src/engine.js";

const engine = new EngravingEngine();

const result = engine.render({
  schemaVersion: 1,
  template: "barrel",
  templateVersion: 1,
  seed: 18472,
  style: "copperplate",
  params: { width: 1, height: 1, wear: 0.2 }
}, {
  width: 256,
  height: 256,
  renderer: "canvas",
  background: "transparent"
});

// Expected result contract:
// { canvas, width, height, renderMs, markCount, recipeBytes, cacheHit }
```

Additional operations, introduced when needed:

- `registerTemplate(id, definition)`
- `registerStyle(id, profile)`
- `validateRecipe(recipe)`
- `generateCommands(recipe, options)`
- `clearCache()`

The library should not directly mount UI, load game state, or attach listeners to the host page. Export and rendering behavior must be documented. SVG output can be introduced with a separate result field when implemented.

### 2.5 Recipe and reproducibility rules

Recipes are plain JSON, not executable code. Required fields: schema version, template identifier, template version, seed, style identifier, and approved template parameters. Optional fields are introduced through explicitly versioned schemas.

Example:

```json
{
  "schemaVersion": 1,
  "template": "barrel",
  "templateVersion": 1,
  "seed": 18472,
  "style": "copperplate",
  "params": {
    "width": 1,
    "height": 1,
    "wear": 0.2
  }
}
```

- Validate identifiers, numeric bounds, required fields, resolution limits, and parameter types. Reject invalid inputs with useful errors.
- Use a documented seeded pseudorandom number generator. Never call Math.random() inside illustration generation.
- Derive independent seeds for components (e.g. barrel staves, iron bands, wood grain) so that editing one component does not randomly alter all others.
- Keep geometry and style separate. A style change must not change object identity.
- Include effective style values, engine/template versions, seed, normalized parameters, output dimensions, renderer, and background in cache identity.
- Guarantee deterministic command generation for the same normalized inputs and versions. Do not promise byte-identical raster output across browsers, operating systems, or antialiasing implementations.
- Version recipes and templates deliberately; provide migration or explicit compatibility errors rather than silently changing saved characters.

## 3. Visual grammar

### 3.1 Marks

The shared toolkit must support:

| Technique | Purpose |
| --- | --- |
| Variable-width strokes | Edges, details, directional line weight |
| Hatching | Tonal shadows with parallel marks |
| Crosshatching | Deep shadows and overlapping tonal layers |
| Contour hatching | Curved marks that describe surface form |
| Stippling | Fine tonal gradations, particularly on skin |
| Tapered lines | Natural ends and engraver-like strokes |
| Negative engraving | Light marks or gaps against dark fields |
| Controlled irregularity | Subtle changes in spacing, shape, and weight |

Marks must be clipped to the intended region. Overlaps, line ends, and clipping boundaries should be intentional. Negative engraving should use appropriate compositing or masks, especially when rendering onto transparent backgrounds.

### 3.2 Geometry, shading, and materials

Geometry defines visible silhouettes and component regions using paths, curves, primitives, transformations, and explicit layer order.

Shading must convey form, not merely apply a repeated pattern. Each region can provide a tonal field (how dark the surface should be) and an orientation field (how marks follow that surface). Map tone to mark density, stroke weight, stipple size, or overlapping hatch layers. Start with analytic gradients and simple 2D surface descriptions rather than 3D meshes.

Material presets should tune these rules:

- Wood: directional grain, knots, planks, rough edges.
- Iron: sharper boundaries, contrasting highlights, controlled dark bands.
- Cloth: folds, soft curves, fine directional marks.
- Stone: broken contours, irregular texture and fractured planes.
- Leather: curved surfaces, subtle grain, seams and wear.
- Skin: restrained outlines, fine stippling and local contour shading.

### 3.3 Style profiles

Style profiles change the presentation without changing base geometry. Initial candidate profiles:

| Profile | Characteristics |
| --- | --- |
| Copperplate | Very fine strokes, subtle line-weight changes, fine stippling |
| Newspaper engraving | Moderately bold lines, pronounced contrast, simplified tonal detail |
| Woodcut | Bold silhouettes, strong negative space, sparse heavy marks |

Develop copperplate first as the primary target. The remaining profiles can follow once controls and rendering are stable.

Example starting values (in design-space units; to be tuned in the laboratory):

```js
const copperplate = {
  ink: "#302b24",
  paper: "#f2ebdd",
  outlineWeight: 1.2,
  hatchSpacing: 2.4,
  hatchAngle: 45,
  crossHatchAngle: 115,
  stippleSize: 0.45,
  lineVariation: 0.15,
  inkIrregularity: 0.08,
  contrast: 0.85
};
```

Keep the washed-out antique palette compatible with Dust to Dollars. Transparent output must be available so the game can supply its own paper background. At small sizes, simplify marks to preserve readability rather than blindly shrinking dense engravings.

## 4. Development laboratory — Engraving Lab

The laboratory is the first deliverable and the main environment for developing and evaluating the artwork. It is a standalone static browser page, not a game screen.

Required capabilities, introduced as their supporting engine features become available:

- Select an illustration and style.
- Preview at 64, 128, 256, and 512 pixels; allow comparing small and large output.
- Set seed, regenerate the same seed, and generate a new seed.
- Adjust relevant mark parameters: density, line weight, angle, stipple size, irregularity, contrast.
- Display recipe JSON and allow import/export with validation.
- Display render time, mark count, recipe byte size, and renderer/resolution.
- Display and compare optional local reference artwork side by side without uploading or embedding it into runtime assets.
- Export a rendered image for inspection; PNG first, SVG when supported.
- Reset controls to template or style defaults.
- Show clear errors for invalid settings and unsupported features.

The laboratory must use the public engine API, not private shortcuts. Controls should be functional and only expose supported settings. Keep the interface simple; invest effort in the artwork and diagnostics rather than ornamental UI.

## 5. Roadmap and milestone gates

Milestones are ordered by dependency. Complete the acceptance checks or explicitly document exceptions before moving forward. Quality benchmarks and performance targets below are proposed gates, not measured results. Avoid speculative subsystems before the current milestone needs them.

### M0 — Standalone laboratory and baseline

**Purpose:** Establish a repeatable place to test the engine.

**Implementation**
- Bootstrap the standalone HTML/CSS/JS project and a minimal Canvas rendering path.
- Establish recipe schema, seeded generation, laboratory controls, and metrics.
- Choose a small visual benchmark set: sphere, wooden barrel, wooden crate, cloth sack.
- Collect reference examples where available; record source and rights for any distributed reference image.
- Add a minimal test harness and a development server/run procedure.

**Acceptance**
- [ ] Opens from a static local server without dependencies.
- [ ] Displays a simple generated illustration and allows regeneration.
- [ ] Import/export round-trips a recipe.
- [ ] Displays measured rendering time and recipe size.
- [ ] Invalid inputs do not crash the laboratory.
- [ ] Same inputs generate identical normalized drawing commands.

**Deliverable:** Working development laboratory and baseline specification.

### M1 — Engraver's toolkit

**Purpose:** Establish reusable drawing primitives.

**Implementation:** Paths and clipping, variable/tapered strokes, hatching, crosshatching, contour strokes, stippling, negative-space marks, controlled seeded irregularity.

**Acceptance**
- [ ] At least six reusable mark-making functions are demonstrated.
- [ ] Each supports relevant density, weight, tone, direction and seed parameters.
- [ ] Marks remain inside intended clipping regions (including curved and concave shapes).
- [ ] Rendering is stable with repeated identical inputs.
- [ ] Demonstration swatches distinguish each mark type.
- [ ] No unseeded procedural randomness.

**Deliverable:** Core engraving library v0.1.

### M2 — Geometry and tonal shading

**Purpose:** Make engraved marks describe form and materials.

**Implementation:** Cubes, cylinders, spheres, cones and organic curves; local coordinate transforms; region-based directional/tonal fields; layer composition; initial wood, iron, cloth, stone, leather and skin material presets.

**Acceptance**
- [ ] Recognizable shading on spheres, cubes, cylinders, cones and curved surfaces.
- [ ] Changing light direction produces appropriate changes in shadow and highlight.
- [ ] Five distinguishable tonal values achieved predominantly through ink marks and negative space.
- [ ] Six visually distinguishable candidate material treatments.
- [ ] Four benchmark objects can be rendered from shared primitives: sphere, barrel, crate, sack.
- [ ] The four objects remain recognizable at 64 and 128 pixels and display detail at 256 and 512 pixels.
- [ ] Record render-time, mark-count and recipe-size baselines.

**Deliverable:** First complete proof of concept; reusable shading and material system.

**Gate:** Review artwork quality, usability and measured tradeoffs before committing to production-scale illustration templates.

### M3 — Production commodities and first game integration

**Purpose:** Produce usable assets early and prove integration.

**Implementation:** Template registry, reusable commodity families, style defaults, resolution handling, lightweight caching, and a minimal host adapter. Prioritize game-relevant items; candidate targets include flour sacks, whiskey barrels, lumber, coal, coffee, textiles, ore, tools, crates, grain, salt, tobacco, livestock feed, and other inventory items. Confirm the final set against the actual game commodity list.

**Acceptance**
- [ ] Twenty recognizable commodity illustrations, with no required raster art for those templates.
- [ ] All usable at 64 and 128 pixels; shared style identity at larger sizes.
- [ ] Common objects reuse shading, geometry, and material functions rather than duplicate them.
- [ ] Recipe variants change meaningful attributes (not just random visual noise).
- [ ] Compare bundle and recipe sizes against compressed image equivalents using equivalent visual quality and display dimensions.
- [ ] Repeated requests reuse cached output where appropriate.
- [ ] Document a working minimal game adapter; integrate into inventory or market when the game repository is available.
- [ ] Record any integration blocker separately; do not claim integration if only the adapter is demonstrated.

**Deliverable:** Engine v0.5 candidate and first production asset collection.

### M3.5 — Geometry-first correction and authoring controls (inserted after Sprint 3)

**Finding:** The Sprint 3 timber and barrel proofs exposed inconsistent end-cap and hoop curvature. A convincing engraving must be built on a coherent object, not corrected with extra ink marks.

**Architecture decision:** Preserve Canvas and the existing command/material layers. Add orthographic 3D-to-2D projection of procedural geometry (not a general-purpose 3D renderer). Circular cross-sections, revolved profiles, convex extrusions, and visible surfaces share world coordinates. Derive silhouettes, band edges, grain, contour marks, occlusion, and attachment locations from those coordinates. Lighting remains independent of camera and geometry. Authoring preview includes a wireframe construction mode; recipe parameters persist independently of presentation mode.

**Acceptance**
- [x] Shared projection and geometry implemented for cylinders, cones, revolved barrels, and convex extrusions.
- [x] Barrel end/hoop arcs and timber front/rear rings derive from the same solid, including at changed camera angles.
- [x] Corrected barrel, whiskey, timber, cylinder, cone, and cube templates use version 3; explicit v1 and v2 recipes remain reproducible.
- [x] Camera azimuth/elevation, physical proportions, and barrel bulge editable; construction wireframe selectable.
- [x] Numerical geometry tests, old-command hash checks, and diagnostic before/after sheet.
- [x] Chromium smoke verification (GitHub Actions run 51182563970).
- [ ] Visual acceptance of corrected reference specimens.

**Deliverable:** Version 0.3.5 geometry proof. Geometry accuracy is a separate gate from engraving quality; neither deterministic output nor a passing raster test alone proves visual usability.

### M3.5b — Engraving fidelity gate (barrel reference)

User review identified unengraved patches below the upper hoop that changed as light elevation moved from 30° to 57°. Treat light-independent mark geometry separately from illumination. The reference barrel and whiskey use version 4; v3 remains available for comparison.

- [x] Fixed surface-coordinate grain and crosshatch fields with independent component seeds.
- [x] Primary lines span the wood from end to end, clipped by actual geometry; illumination changes ink widths rather than rerolling grain.
- [x] Progressive crosshatch, variable-width ribbons, tapered grain details and projected-spacing limits.
- [x] Profile-slope-aware normals, separately illuminated cap and iron bands.
- [x] Reproduce the two reported settings in the lab and compare 15°, 30°, 57°, 75°.
- [x] Preserve version 1–3 command hash regression fixtures.
- [x] Chromium coverage regression at the reported settings (CI run 51185395802).
- [x] User approved improved barrel shading and directed work to continue.

**Gate:** Do not apply the new shading indiscriminately to other families until this reference is reviewed. Retain code-only rendering and measured icon-size costs. Blank highlights are legitimate; randomly relocated patches or missing midtone coverage are not.

### M3.6 — Requalify commodity catalog before expansion

- Inventory all 20 goods by shape family; classify geometry defects, material defects, and presentation-only defects.
- Migrate remaining rigid forms to projected geometry as needed: extruded crates, planks and shingles; rotational objects; shared assembly and attachment points. Use authored surfaces for soft sacks, cloth, and irregular piles where rigid primitives are unsuitable.
- Add template-specific editable parameters and a geometry-only inspection mode as appropriate. Preserve earlier versions and use deterministic migrations only when explicitly selected.
- Review every commodity at 40, 80, 128 and 256 pixels. Require internally consistent construction, no unintended overlap or clipping, recognizable silhouettes, acceptable mark density, and useful control ranges.
- Record actual browser timing, recipe size, and side-by-side comparison. Keep fallback adapter available; do not deploy to the game until the production quality gate is met.
- **Exit gate:** All 20 commodities individually accepted or explicitly deferred with a fallback. Only then unlock M4.

**Sprint 3.6 implementation:** 13 additional v4 commodity assemblies (hard tack, tins, copper/silver ingots, timber, shingles, planks, spokes, canvas/denim bolts, blankets, ore/coal). Whiskey retains the barrel v4 reference. Six are deferred to legacy v2: cornmeal, dried beans, coffee, salt pork, gold dust and picks/shovels. These need deformable, concave or compound component geometry, not forced rigid approximations. The lab review gallery classifies every item and allows v2/v4 comparison at four resolutions. Host resolver `fallbackDeferred: true` explicitly routes six deferred assets to the existing game art. None of the 13 new candidates are automatically deemed visually approved merely because their geometry/raster checks pass. Chromium CI run 51189679364 passed 80 commodity raster checks and the review gallery.

### M3.7 — Reference-assisted authoring

The existing procedural geometry is useful for regular solids. Complex silhouettes, overlapping tools, deformable materials and irregular goods need a human-correctable alternative, rather than more approximate rigid assemblies.

- [x] Separate browser Reference Studio: local PNG, JPEG, WebP or basic SVG as temporary authoring underlay, never part of runtime recipes.
- [x] Trace outer silhouettes or enclosed regions; threshold and simplification controls; manual outlines, editable vertices, cutouts and component order.
- [x] Assign material, grain axis, shallow convex/concave/cylindrical relief, light and ink style; preview wireframe and engraving.
- [x] Versioned schema 2 data-only recipe; strict validation, bounded complexity, deterministic rendering from the same recipe, independent of source pixels.
- [x] Crossed pick and shovel and placer gold pan as demonstrator recipes, not production replacements.
- [ ] Owner review using real reference outlines; establish acceptable silhouette and mark fidelity at inventory size before migrating deferred commodities.
- [ ] Later: reusable curves, richer material-specific marks and depth-aware surfaces where justified by visual review.

**Scope:** Fixed-view relief, not a 3D reconstruction or automatic semantic segmentation. Runtime camera rotation of reference illustrations is intentionally unsupported. Existing schema 1 commodity recipes are preserved. All six deferred production assets retain their fallback disposition until individually approved.

### M3.8 — Accelerate commodity proofing

User review identified excessive per-part editing, lack of named construction management, and broken exterior edges in enclosed-region traces.

- [x] Multi-select component material and surface editing; geometry edits remain single-component.
- [x] Name and associate a reference recipe with any of the 20 commodity IDs; save and reload browser-local named recipes; export named JSON.
- [x] Independent ink-only exterior contour trace with optional small gap closing. Preserve interior regions and draw exterior strokes last; undo and remove supported.
- [x] Visible active drawing mode with vertex count.
- [ ] Validate with owner-provided commodity outlines; approve each candidate before updating production defaults.

The new optional recipe fields are additive; previous reference and legacy drawings remain unchanged. Local saved recipes are not automatically production assets. Export and review the recipes as part of the catalog quality gate.

### M3.9 — Commodity path library

- [x] Separate commodity navigation (open most recent browser draft, published canonical JSON, or clearly labeled empty construction) from assigning the currently edited artwork.
- [x] Canonical root `data/<commodity_id>.json` convention; strict identity/geometry validation and explicit repository-version load. `Save path to library` downloads the canonical filename and saves a named browser draft when available; it does not commit to GitHub.
- [x] Document reference folder conventions for owner/agent-assisted construction. Prefer clean line art; photos may need interpretation and redrawing. Use rights-cleared source material.
- [ ] Owner reviews candidates at inventory size. Only approved recipes replace production art through the host resolver; retain original SVGs as fallbacks during migration.

### M3.10 — Shaded-reference transfer and streamlined proofing

- [x] Separate foreground geometry from reference luminance; detect a silhouette from border-background contrast, then sample a bounded tonal control mesh and render seeded stippling with local tonal-transition emphasis.
- [x] Support gradient-filled basic SVGs, preserve legacy line-art modes and reference recipes, and expose background tolerance, tone detail, ink/contrast adjustments and removal of captured tone.
- [x] Simplify the studio to one asset selector, upload/trace/edit, save or clear. Advanced geometry and JSON controls remain collapsible.
- [ ] Review colored references at inventory size; flat source tones are not rotatable 3D geometry. Low-contrast boundaries may need manual correction.

### M3.11 — Composable reference layers and precision editing

- [x] Add traced stipple, line-art and silhouette layers non-destructively; outline-only layers render ink without paper fill or hatching.
- [x] Move a whole selected component or group, including cutouts and captured tone, with one undoable translation.
- [x] Add 2.5× editor zoom, panning and zoom-aware vertex hit testing; keep saved coordinates and actual proof unchanged by view navigation.
- [ ] Owner validates layered canned peaches and reused weighing-pan geometry against references.

### M4 — Modular illustration families

**Purpose:** Generate related structures using reusable components.

**Dependency:** M3.5–M3.11 geometry/quality gates must pass before work begins.

**Implementation**
- Buildings: walls, roofs, doors, windows, foundations, chimneys, porches, storefronts, signs.
- Vehicles: wheels, frames, axles, wagon beds, covers, cargo and wear.
- Machinery: gears, boilers, belts, support frames and other components as needed.
- Shared attachment points, transforms, layer order, and material overrides.

**Acceptance**
- [ ] Ten distinct buildings generated from shared building components.
- [ ] Five wagon types generated from a shared wagon system.
- [ ] Changes to dimensions, materials, and wear do not require redrawing all components.
- [ ] Combinations avoid unintended clipping, occlusion and overlapping parts.
- [ ] Components can be reused across multiple templates.

**Deliverable:** Modular object and structure generators.

### M5 — Procedural scenery

**Purpose:** Reflect geography, seasons, and simulated urban growth.

**Implementation:** Terrain profiles, vegetation, water, sky, depth layers, atmospheric perspective, building placement, and controlled compositions. Use region, season, town size, prosperity and development as recipe inputs rather than hardcoded historic outcomes.

**Acceptance**
- [ ] Five distinct landscape types, such as prairie, desert, mountain, woodland, river valley.
- [ ] Generate 100 seeded variants and inspect a contact sheet for obvious repetition or invalid composition.
- [ ] Town growth/prosperity create visible changes without requiring new authored images.
- [ ] Region and season affect appearance.
- [ ] Scenes remain consistent with the established engraving style.

**Deliverable:** Procedural landscapes and townscape generator.

### M6 — Portrait engine

**Purpose:** Generate historically styled character portraits while preserving identity.

**Implementation:** Carefully authored facial bases and stable facial landmarks; local curvature and tonal fields for face shading; parameterized hair, facial hair, headwear, clothing, expression and aging. Begin with high-quality base geometry, not entirely randomized human anatomy.

Separate persistent identity (facial geometry and character seed) from mutable state (age, expression, clothing, wear). Derive component seeds independently, so a hat change does not change the face.

**Acceptance**
- [ ] At least six structurally distinct, carefully authored base faces.
- [ ] Generate and evaluate 100 visibly distinguishable portraits.
- [ ] Support diverse characters, ages, and historically plausible clothing.
- [ ] A character remains recognizable across age, clothing and expression variants.
- [ ] Fine stippling and contour marks communicate facial planes, rather than cartoon-like flat fills.
- [ ] Portraits are convincing at intended game display sizes.
- [ ] Owner approves representative examples in comparison with the historical engraving references.

**Deliverable:** Portrait generator. This milestone is explicitly subject to a visual-quality gate; a hybrid authored/procedural approach remains acceptable if it produces superior art.

### M7 — Optimization, compatibility, and release

**Purpose:** Make the engine stable and maintainable in actual gameplay.

**Implementation:** Memory-bounded LRU-style cache, resolution-aware mark simplification, diagnostic benchmarking, optional worker/off-main-thread rendering where warranted, SVG backend for suitable output, batch exports, recipe migration, regression testing, and integration documentation.

**Acceptance**
- [ ] Cache identity includes all output-relevant inputs and versions.
- [ ] Cache is bounded by a configurable memory budget; eviction is tested.
- [ ] Cached artwork is reused without regeneration.
- [ ] No noticeable gameplay disruption on representative target hardware.
- [ ] Supported historical recipes render consistently after changes or migrate explicitly.
- [ ] Visual regressions are reviewed at multiple resolutions.
- [ ] Document public API, new template authoring, testing, and game-host integration.
- [ ] Verify output and recipe exports; no missing runtime dependencies.

**Deliverable:** Engraving Engine v1.0.

## 6. First sprint: bounded proof of concept

The first sprint spans a minimal subset of M0–M2. It is an experiment, not a commitment to complete all materials, rendering modes, or milestone gates immediately.

### Sprint goal

Create an independent laboratory that generates a sphere, wooden barrel, wooden crate, and cloth sack in a consistent engraved style. The same shared primitives and shading model must be used across these objects.

| Object | Technical capabilities it proves |
| --- | --- |
| Sphere | Curvature, tonal shading, curved hatching |
| Barrel | Cylindrical forms, wood texture, iron bands, layered parts |
| Crate | Planar geometry, simple perspective, wood grain, sharp boundaries |
| Sack | Organic curves, cloth folds, negative space, controlled irregularity |

### Implementation order

1. Bootstrap the static browser laboratory and minimal Canvas renderer.
2. Implement deterministic PRNG, recipe validation and simple paths/clipping.
3. Implement hatching, crosshatching, curved strokes, stippling, and varying line weight as needed.
4. Implement the sphere, then barrel, then crate, then sack. Extract shared logic as repetition becomes evident.
5. Add working seed and style controls, JSON import/export, and metrics.
6. Produce a baseline contact sheet at four display resolutions.
7. Run repeatability, invalid-input, visual and performance checks.
8. Review results with the project owner and record known shortcomings.

### Sprint exit criteria
- [ ] Can run the laboratory independently using documented commands.
- [ ] All four illustrations are generated from code, without runtime image assets.
- [ ] All share a coherent engraving style and are recognizable at inventory-scale resolution.
- [ ] Seed, density, stroke weight and appropriate style controls work.
- [ ] Identical recipes reproduce identical command streams.
- [ ] JSON import/export works; malformed recipes produce understandable errors.
- [ ] Baseline render times, mark counts, recipe sizes and limitations are recorded.
- [ ] Source and tests are portable to a standalone repository.
- [ ] Owner reviews the four images before approving broader development.

**Out of scope:** Full portrait engine, procedural towns, SVG backend, game integration, exhaustive materials, complex worker architecture, and full production cache management.

## 7. Measurement and testing

### 7.1 Initial proposed budgets

| Metric | Candidate budget |
| --- | --- |
| Commodity recipe | Average < 1 KB UTF-8 JSON |
| Character recipe | Average < 2 KB UTF-8 JSON |
| Small illustration render | < 20 ms at 128 × 128 on representative hardware |
| Detailed portrait render | < 250 ms at 512 × 512; off the critical gameplay path |
| Cache lookup | < 5 ms, excluding any first-time rendering |
| Runtime external dependencies | 0 |
| Determinism | identical normalized drawing commands for identical recipe, versions and settings |

These are experimental targets, not performance claims. Report the actual environment and resolution, cold start versus warm cache, elapsed generation and drawing time, mark count, and median/p95 across a reasonable repeated sample (initially 30 runs). Separate first-time rendering from cached retrieval. Adjust budgets after a measured baseline rather than redesigning prematurely.

### 7.2 Storage comparison

Compare complete deployment sizes under equivalent image quality and resolution:

- Raster approach: sum of compressed image asset bytes plus any necessary metadata.
- Procedural approach: compressed shared runtime code, templates, style definitions, and recipe data.
- Generated in-memory bitmap caches are a distinct memory cost and must not be counted as zero.

Illustrative example only: 2,000 compressed assets averaging 60 KB would total approximately 120 MB. A 500 KB shared engine plus 2,000 recipes averaging 0.8 KB would total approximately 2.1 MB before transport compression. This is hypothetical, excludes cache storage, and assumes comparable visual quality.

### 7.3 Test categories

- **Unit:** PRNG, recipe validation, transformations, tone mapping, cache key identity.
- **Determinism:** repeated command serialization/hash at fixed recipe and output settings; component seeds remain independent.
- **Rendering:** clipping, ordering, transparency, scaling, supported marks and materials.
- **Visual:** approved representative contact sheets, comparing the same recipe at multiple display sizes. Use tolerant image comparisons within the same renderer environment and human review for intentional art changes.
- **Performance:** uncached and cached measurements at defined sizes.
- **Robustness:** invalid schema versions, missing templates, extreme dimensions, invalid parameters, import failures.
- **Integration:** public API functions without game-specific state or dependencies.

At the end of every milestone record: completed criteria, screenshots/contact sheets, benchmark results, known defects, decisions, limitations, and next priorities.

## 8. Proposed repository layout

Create modules when needed; the tree describes the intended mature structure, not a demand to create empty files.

```text
engraving-engine/
├── EngravingProject.md
├── README.md
├── index.html
├── lab/
│   ├── laboratory.js
│   └── laboratory.css
├── src/
│   ├── engine.js
│   ├── core/
│   │   ├── geometry.js
│   │   ├── random.js
│   │   ├── recipe.js
│   │   ├── composition.js
│   │   └── lighting.js
│   ├── primitives/
│   │   ├── strokes.js
│   │   ├── hatching.js
│   │   ├── stippling.js
│   │   └── contours.js
│   ├── materials/
│   ├── renderers/
│   │   ├── canvas.js
│   │   └── svg.js (later)
│   ├── templates/
│   │   ├── commodities/
│   │   ├── buildings/
│   │   ├── vehicles/
│   │   ├── landscapes/
│   │   └── portraits/
│   └── styles/
│       ├── copperplate.js
│       ├── newspaper.js (later)
│       └── woodcut.js (later)
├── recipes/
├── references/ (development only; exclude from runtime package)
└── tests/
```

## 9. Development discipline

1. Build the smallest useful vertical slice first; favor visual proof over elaborate architecture.
2. Start with one renderer and material/shading functions proven by real templates.
3. Reuse geometry and mark-making code. Extract abstractions after they serve demonstrated needs.
4. Do not animate or regenerate static engravings unnecessarily.
5. Keep runtime assets, development references and generated test screenshots separate.
6. Prefer meaningful variation in form, composition, and state over cosmetic randomness.
7. Do not sacrifice art quality just to eliminate raster files.
8. Use versioned recipes, explicit migrations and tests so future illustrations do not accidentally change saved-game characters.
9. Only expose functional features in the laboratory.
10. Keep Dust to Dollars integration thin; the engine should remain portable to other projects.

### Milestone handoff record

At each milestone, maintain a concise record with:
- milestone identifier and engine version;
- completed acceptance checks and exceptions;
- files/modules implemented;
- representative artwork and performance measurements;
- decisions and technical debt;
- next milestone and immediate next task.

## 10. Owner review and initial decisions

The proposed defaults are Canvas-first, normalized 256-unit design space, copperplate-first, a standalone browser laboratory, and a first sprint limited to the four benchmark objects. The resolution and performance budgets, diagrammed API, recipe field names, and directory layout are planning choices subject to refinement once the proof of concept exists.

No implementation, game integration, or performance verification is implied by this specification alone.

**Next action:** Create the standalone Engraving Lab and complete the first four-object proof of concept. Review it before proceeding to production commodities.
