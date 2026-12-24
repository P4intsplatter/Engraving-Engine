# Authoring references (not runtime art)

These are primarily **subject references**, not approved style exemplars. For generative authoring see [v1.0 profiles](../profiles/README.md) and the [approved commodity aesthetic benchmark](../benchmarks/g0/README.md). Source images may be low-resolution, modern vectors, line art or pictures; they do not require tracing or cleanup for the manual generation path. Keep existing names and locations for legacy compatibility. The Production Studio explicitly maps existing case-sensitive filenames in `src/production/catalog.js`; update the map and tests if a vetted subject reference is added or moved. Unmapped goods (including Trail Mules) use paste/upload. Track rights and attribution before promotion.

## Legacy procedural tracing guidance

Use one reference per commodity named by its stable ID, e.g. `salt_pork.png`, `gold_dust.webp`, `picks_shovels.svg`. For line art, use closed contours. Colored illustrations and gradient artwork with uniform backgrounds can use Trace shaded artwork; photos with complex backgrounds may require outline preparation. Use rights-cleared or public-domain references, and keep a source/license note for each. Do not put private or unlicensed material into the public repository.

An authoring agent can load the reference, trace the silhouette and closed regions, correct geometry, assign materials, render at inventory sizes, and save a candidate recipe to `data/<commodityId>.json`. Human visual approval is still required; no reference image is embedded in the recipe or needed at runtime.
