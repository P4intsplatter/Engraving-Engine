# Authoring references (not runtime art)

Use one reference per commodity named by its stable ID, e.g. `salt_pork.png`, `gold_dust.webp`, `picks_shovels.svg`. For line art, use closed contours. Colored illustrations and gradient artwork with uniform backgrounds can use Trace shaded artwork; photos with complex backgrounds may require outline preparation. Use rights-cleared or public-domain references, and keep a source/license note for each. Do not put private or unlicensed material into the public repository.

An authoring agent can load the reference, trace the silhouette and closed regions, correct geometry, assign materials, render at inventory sizes, and save a candidate recipe to `data/<commodityId>.json`. Human visual approval is still required; no reference image is embedded in the recipe or needed at runtime.
