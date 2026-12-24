# Repository housekeeping — 2026-12-24

## Baseline and scope

Audited main commit `2b97d838f6d01d1d652bc500f49acc9a07d1342a` (merged PR #6).
The production Studio has 42 D2D commodity targets; procedural rendering still has 20
commodity recipes. This pass changes entry navigation, reference-path mapping, documentation,
ignore rules and regression tests only. It must not change the rendering/processing algorithms,
profile JSON, approved art, exported archive format, game repository or provider policy.

## Landing and compatibility

- The Pages root and plain `index.html` open `engraving-studio.html`.
- The former lab is preserved at `procedural-lab.html`. Existing
  `index.html?commodity=<id>` links redirect there with their query intact.
- Reference Studio, catalog review, integration preview and benchmark links retain their paths.
  All internal navigation uses project-relative paths (compatible with a Pages project subdirectory).
- Historical specifications/notes remain for provenance; use README and the production handoff
  for the current workflow.

## Live subject-reference dependencies

The nine existing mapped images are listed in `src/production/catalog.js`. Four previously
unmapped references (Dried Salmon, Draft Oxen, Range Cattle, Breeding Horses) now auto-load.
The current main tree has no `references/Commodities/` directory and no Trail Mules image.
Do not guess paths or copy a similar animal as a substitute; use the existing vetted paste/upload
fallback. Preserve case, including `Coffee_beans.png` and `Dried_salmon.png`.
The active benchmark is `benchmarks/g0/benchmark-01.png`; the newspaper proof is
`benchmarks/g0/newspaper-03.png`. Profiles and the three legacy recipe JSON files in
`data/` remain at their established paths.

## Storage audit (tracked working tree, before this PR)

132 tracked files total 11,881,264 bytes (11.88 MB), including:

| Area | Bytes |
| --- | ---: |
| benchmarks/ | 8,520,536 |
| references/ | 2,271,090 |
| root files | 739,745 |
| other directories | 349,893 |

GitHub reports approximately 193 MB of repository storage, which includes historical Git data;
the tracked size is not the same metric. Deleting a file from the current tree does not delete
its historical objects.

One exact duplicate was identified by Git blob SHA: `EngravingSprint1-ContactSheet.png` and
`benchmarks/contact-sheet.png` (576,227 bytes each, blob
`dbc458ffb7b466e96d68025a7dd36ccd30a0b9da`). The latter is the legacy visual audit output.
No current text reference to the root copy was found; external bookmarks and owner intent
are unknown. It is a removal candidate, not an authorized deletion.

Historical sprint benchmarks, reference images and previous profiles are retained; no
image is deleted, relocated, or declared rights-cleared in this PR. Review actual candidates,
dependencies, distribution rights and private backups with the owner before removals.
No history rewriting, security-setting changes, or secret-scanning alert changes.

Local `engraving-batch-*.zip` archives, root `assets/masters/`, and generated browser
shading metrics are ignored. The ignore rules do not make files private or remove anything
already tracked. Keep batches outside the public repository; only curated rights-cleared
authoring references belong here, and finished runtime derivatives belong in D2D.

## Verification

Run `npm test` and `python tests/browser-smoke.py` while serving this repository with a local
HTTP server. The browser test now covers the Pages landing path, legacy deep link,
mapped references and unmapped fallback, production request/approval/batch export and all
existing procedural/reference editor checks. Use a project-subdirectory URL when possible
to catch accidental root-relative paths. The PR is for owner review rather than automatic
deployment.

Local check of this change: all 62 Node tests passed, all six HTML entry pages' local
link targets exist with correct case, all nine mapped references plus the active benchmark
decode, and the production catalog's 42 IDs match the current D2D goods list exactly.
The browser test could not start locally because the Chromium executable was not installed;
the expanded browser regression is intended to run in the existing GitHub Actions CI.
Do not treat this as browser acceptance until that check passes.
