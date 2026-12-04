# Neon Work theme — notes for Claude

An Obsidian theme, companion to the Neon Work plugin (`../neon-work-obsidian`). `theme.css` is built from `src/` by `node tools/build.mjs`: edit `src/`, never `theme.css`. `src/palettes.css` comes from the plugin repo (`node tools/palettes.mjs --theme ../neon-work-theme/src/palettes.css` there), so the palettes always match the plugin's.

## Releases
- `tools/release.sh patch | minor | major | X.Y.Z [--dry-run]` (`current` shows where releases stand, `retry` restarts GitHub's side). It needs `docs/release-notes/X.Y.Z.md`.
- The README's `[!NOTE]` block at the top holds only the current and the previous release, newest first ("**X.Y.Z:** what's new. See [the release notes](docs/release-notes/X.Y.Z.md)."). Adding a release drops the oldest. The block ends with "Earlier releases: see [all the releases on GitHub](https://github.com/27escape/neon-work-theme/releases), or the [release notes](docs/release-notes/) here."
- Kevin pushes and releases himself.

## Rules
- Examples, screenshots and sample notes use the plugin's sample vault and its fictional names (Contoso, Globex, Acme Widgets; Sam Taylor, Sofia Reyes, Marcus Hale…), never names or content from a real vault. Git history is left as it is.
- Commits: author Kevin Mulholland <kevin@27escape.com>, no Claude attribution lines.
- MIT licence; icons from Lucide (ISC). Strip any metadata from copied SVG or PNG files (`tools/build.mjs` does it for the icons).
