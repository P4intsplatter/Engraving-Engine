# Commodity path library

Put reviewed, image-free schema 2 reference recipes here, one canonical file per commodity, named by its stable ID (e.g. `salt_pork.json`, `gold_dust.json`, `picks_shovels.json`). The JSON's `commodityId` must match the filename. Reference Studio loads these files automatically if there is no local saved draft for the selected commodity. Local drafts take precedence; **Reload repository path** (under Recipe JSON) explicitly retrieves the published file.

**Save path to library** downloads the canonical filename and saves a local draft when possible. The browser cannot write into a GitHub repository on its own. Move the downloaded JSON here and commit it to publish. No manifest is required. The loader also recognizes the two existing legacy filenames salt-pork.json and placer-gold.json if the canonical file is missing.

Files in this folder are review candidates, not automatically approved production assets. The existing production resolver and SVG fallback stay intact until the owner explicitly approves replacements. Never put reference images here; put permitted source material in `references/` during authoring instead.
