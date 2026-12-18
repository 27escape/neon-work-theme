# Neon Work theme — notes for Claude

An Obsidian theme, companion to the Neon Work plugin (`../neon-work-obsidian`). `theme.css` is built from `src/` by `node tools/build.mjs`: edit `src/`, never `theme.css`. `src/palettes.css` comes from the plugin repo (`node tools/palettes.mjs --theme ../neon-work-theme/src/palettes.css` there), so the palettes always match the plugin's.

## Releases
- `tools/release.sh patch | minor | major | X.Y.Z [--dry-run]` (`current` shows where releases stand, `retry` restarts GitHub's side). It needs `docs/release-notes/X.Y.Z.md`.
- The README's `[!NOTE]` block at the top holds only the current and the previous release, newest first ("**X.Y.Z:** what's new. See [the release notes](docs/release-notes/X.Y.Z.md)."). Adding a release drops the oldest. The block ends with "Earlier releases: see [all the releases on GitHub](https://github.com/27escape/neon-work-theme/releases), or the [release notes](docs/release-notes/) here."
- Kevin pushes and releases himself.

## Checks
- `node tools/check.mjs`: `theme.css` built from `src/`; `src/palettes.css` the same as the plugin's `tools/palettes.mjs` makes (when `../neon-work-obsidian` is there); Style Settings ids unique and every class it can set used; icons all present and used; no colour written as hex or `rgb()` outside `palettes.css`, tints only from `--nwt-tint-*` / `--nwt-hover-mix`, rounding only from `--radius-*` (or 50%). `tools/release.sh` runs it and `node --test test/*.test.mjs`.
- `node tools/check.mjs --selectors` lists the parts of Obsidian's own pages the theme relies on (`.HyperMD-task-line`, `[data-task]`, `.nav-files-container > div > .nav-folder`…).
- `node tools/dom-check.mjs` (`npm install --no-save playwright && npx playwright install chromium` first) loads `theme.css` onto `test/fixtures/obsidian.html`, a copy of those parts of Obsidian's pages, and checks folder colours, alternative checkboxes and speech bubbles in both views, and the three Style Settings switches.

## After an Obsidian update
The theme is checked against the latest public release of Obsidian (not early-access builds).
Latest public release: **1.15.0** (2 November 2026). Last checked against: *not yet: check 1.15.0, then record it here.* (1.16.0 is in early access: it renames the note views, so check again when it goes public.)
1. Open a note with alternative checkboxes (`[!]`, `[?]`…) and speech bubbles (`[1]`, `[2]`) in Reading view and Live Preview, and look at the file explorer's folder colours.
2. If something looks wrong, refresh `test/fixtures/obsidian.html` from Obsidian's developer tools (how: at the top of that file) and run `node tools/dom-check.mjs`: it says which part no longer matches.
3. Record the version above.

## Naming and shared values
- `--nd-*` is the palette, shared with the plugin (the name comes from Neon Deck, which the plugin grew from); `--nwt-*` is the theme's own. Never write a colour, tint or rounding as a number in `src/` or `tools/build.mjs`: use the palette, `--nwt-tint-faint / -subtle / -soft / -medium / -strong / -bold`, `--nwt-hover-mix`, and Obsidian's `--radius-*`, `--size-*` and `--font-semibold`.
- Obsidian's named colours (`--color-red` … `--color-pink`, their `-rgb` forms for callouts and highlights) are `--nwt-c-*` from `palettes.css`: each its own hue (`NAMED` in the plugin's `tools/palettes.mjs`), lightness checked against each palette's background; the red is the palette's `--nd-danger`. Never point them at the palette's roles (warn, info, accent): orange and yellow came out the same and purple was green in Moss. `--accent-h/-s/-l` come from the palette too.
- Style Settings: setting ids (`nwt-palette`, `nwt-layout`, `nwt-folders`, `nwt-no-checkboxes`, `nwt-no-bubbles`) and their class names stay as they are, since changing them resets people's choices; heading ids are `nwt-heading-*`.
- `SERIES` in `tools/build.mjs` is the ten colours used in turn by speech bubbles and folders.

## Rules
- Examples, screenshots and sample notes use the plugin's sample vault and its fictional names (Contoso, Globex, Acme Widgets; Sam Taylor, Sofia Reyes, Marcus Hale…), never names or content from a real vault. Git history is left as it is.
- Commits: author Kevin Mulholland <kevin@27escape.com> (set in this repo's git config), no Claude attribution lines.
- MIT licence; icons from Lucide (ISC). Strip any metadata from copied SVG or PNG files (`tools/build.mjs` does it for the icons).
