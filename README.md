# Neon Work — an Obsidian theme

The companion theme to the [Neon Work](https://github.com/27escape/neon-work-obsidian) plugin: one palette for the whole app and the plugin's dashboard, alternative checkboxes, speech bubbles, and a choice of layouts. It also works without the plugin.

> [!NOTE]
> **1.1.3:** Obsidian's named colours are the colours they say: in the highlight colour menu, callouts and tags, orange and yellow are no longer the same, and purple is purple in every palette. See [the release notes](docs/release-notes/1.1.3.md).
>
> **1.1.2:** every palette a shade darker; callouts, highlights, the graph and errors follow the palette; a tidy-up of the theme's shared values, with checks for every release. See [the release notes](docs/release-notes/1.1.2.md).
>
> Earlier releases: see [all the releases on GitHub](https://github.com/27escape/neon-work-theme/releases), or the [release notes](docs/release-notes/) here.

![The Neon Work theme: alternative checkboxes and speech bubbles (Sandstone, Compact layout)](docs/screenshots/theme.png)

![With the Neon Work plugin: the dashboard in the same palette](docs/screenshots/dashboard.png)

## Install

In Obsidian: *Settings → Appearance → Themes → Manage*, search for **Neon Work**, then *Install and use*. For the palette, layout and list options, install the **Style Settings** plugin too.

By hand: download `theme.css` and `manifest.json` from the [latest release](https://github.com/27escape/neon-work-theme/releases/latest) into `<your vault>/.obsidian/themes/Neon Work/`, then choose Neon Work in *Settings → Appearance*.

## Palettes

Nine palettes, each in light and dark: **Harbour** (deep sea blue, teal), **Ember** (charcoal, glowing orange), **Moss** (green-grey, sage), **Sandstone** (warm paper, terracotta), **Dusk** (violet night, magenta), **Terminal** (near black, phosphor green), **Glacier** (icy white and blue), **Orchard** (cream, apple red, leaf green) and **Neon** (hot pink and electric cyan). Every palette is checked for contrast: body text at least 12:1, muted text and links 4.5:1, accents 3:1.

With the Neon Work plugin, the palette chosen in *Settings → Neon Work → Dashboard → Theme* colours the whole app. Without it, or to override it, choose a palette in *Style Settings → Neon Work → Palette*. Without either, the theme uses Harbour.

## Layout

*Style Settings → Neon Work → Layout* (with *Settings → Editor → Readable line length* on):

- **Loose:** a narrow column (38rem) with wide margins and airy spacing, for reading and long-form writing.
- **Cosy:** a readable column (46rem) with comfortable spacing.
- **Compact:** a wider column (62rem) and tighter spacing.
- **Minimal:** the full width of the pane, narrow margins.

## Alternative checkboxes

| Type | Shows | Type | Shows |
|---|---|---|---|
| `- [!]` | Important | `- [I]` | Idea |
| `- [-]` | Cancelled (crossed out) | `- [S]` | Amount |
| `- [/]` | In progress | `- [p]` | Pro |
| `- [?]` | Question | `- [c]` | Con |
| `- [*]` | Star | `- [b]` | Bookmark |
| `- [>]` | Moved on (rescheduled) | `- ["]` | Quote |
| `- [<]` | Scheduled | `- [u]` | Up |
| `- [n]` | Note | `- [d]` | Down |
| `- [l]` | Location | `- [w]` | Win |
| `- [i]` | Information | `- [k]` | Key |
| `- [f]` | Fire | `- [~]` | Paused, maybe never (faint text) |

Only `[x]` and `[-]` are crossed out; `[>]` and `[~]` are faint; the others read as normal text. Turn the icons off with *Style Settings → Neon Work → Plain checkboxes*.

## Speech bubbles

`- [0]` to `- [9]` make a conversation: each number is a speaker with a colour of its own, shown in a badge beside the bubble; odd numbers sit on the right.

```markdown
- [0] Are the servers ready for the pilot?
- [1] Nearly: Docker is up, the database is next.
- [0] Great, can we demo on Friday?
```

Turn them off with *Style Settings → Neon Work → No speech bubbles*.

## Folder colours

Each top-level folder in the file explorer gets a colour of its own, taken in turn from the speech bubbles' ten colours, and everything inside it (subfolders, indent lines) shares it. *Style Settings → Neon Work → File explorer → Folder colours*: **Names** colours the folder names and indent lines (the default), **Blocks** also sets each folder on a tint of its colour, and **Off** leaves the explorer plain. The colours follow your palette.

## Building

`theme.css` is made from `src/` by `node tools/build.mjs`; edit `src/`, not `theme.css`. The palettes (`src/palettes.css`) come from the plugin repo, so the theme and the plugin always match: `node tools/palettes.mjs --theme ../neon-work-theme/src/palettes.css` there, then build here. `node tools/check.mjs` checks the theme (built from `src/`, palettes in step with the plugin's, Style Settings, icons, and colours, tints and rounding taken from the shared values) and `node --test test/*.test.mjs` runs its tests; `node tools/check.mjs --selectors` lists the parts of Obsidian's own pages the theme relies on, and `node tools/dom-check.mjs` (needs Playwright) checks the theme against a copy of them in a browser.

## Releasing

First time only: `./tools/setup-repo.sh` creates the GitHub repo (with its description and topics), adds it as `origin` and pushes `main`; it needs the GitHub CLI, signed in (`gh auth login`).

Write `docs/release-notes/<version>.md`, commit, then `./tools/release.sh patch` (or `minor`, `major`, or a version x.y.z; `--dry-run` to check first). It checks that `theme.css` is built from `src/` and runs the checks and tests, sets the version in `manifest.json`, tags and pushes; GitHub Actions then makes the release with `theme.css` and `manifest.json` attached, which is what Obsidian installs. `./tools/release.sh current` shows where releases stand; `./tools/release.sh retry` starts GitHub's side again if its run failed. `--help` for the rest.

## Licence

MIT. The checkbox icons are from [Lucide](https://lucide.dev) (ISC licence). The alternative checkbox characters follow the convention many themes share; this theme's code is its own.
