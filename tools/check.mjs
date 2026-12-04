#!/usr/bin/env node
/* Checks the theme: node tools/check.mjs [--selectors]
 *   1. theme.css is what tools/build.mjs makes from src/
 *   2. src/palettes.css matches the Neon Work plugin's tools/palettes.mjs (when the plugin repo is next to this one)
 *   3. Style Settings: unique ids, and every class it can set is used in theme.css (a default with no rules of its own aside)
 *   4. icons: every checkbox icon exists, every icon in src/icons is used, none keeps metadata in theme.css
 *   5. shared values: no colour written as hex or rgb() outside the palettes, tints only from --nwt-tint-*, rounding
 *      only from Obsidian's --radius-* (or 50% for circles)
 * --selectors lists the parts of Obsidian's own pages the theme relies on (the class names an Obsidian update could
 * change): check those after an update, see CLAUDE.md. Exits 1 when there are problems. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process'; // only to run the plugin's palette script (step 2)
import { fileURLToPath } from 'node:url';
import { buildCss, CHECKBOXES } from './build.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const PLUGIN = path.join(root, '..', 'neon-work-obsidian');

/** The checks → { problems: [...], notes: [...] }. */
export function checks() {
  const problems = [];
  const notes = [];
  const css = read('theme.css');

  // 1. built from src/
  if (buildCss() !== css) problems.push('theme.css is out of date with src/: run node tools/build.mjs');

  // 2. palettes in step with the plugin
  const script = path.join(PLUGIN, 'tools', 'palettes.mjs');
  if (fs.existsSync(script)) {
    const tmp = path.join(os.tmpdir(), `nwt-palettes-${process.pid}.css`);
    try {
      execFileSync(process.execPath, [script, '--theme', tmp], { cwd: PLUGIN, stdio: 'pipe' });
      if (fs.readFileSync(tmp, 'utf8') !== read('src/palettes.css')) problems.push('src/palettes.css differs from the plugin\'s: in ../neon-work-obsidian run node tools/palettes.mjs --theme ../neon-work-theme/src/palettes.css');
    } finally {
      fs.rmSync(tmp, { force: true });
    }
  } else notes.push('the plugin repo isn\'t next to this one (../neon-work-obsidian), so the palettes weren\'t compared with it');

  // 3. Style Settings
  const settings = read('src/00-settings.css').match(/\/\* @settings([\s\S]*?)\*\//)[1];
  // the settings are a list ("  -" then the item's lines); the sheet's own id comes before it
  const items = settings.split(/\n\s+-\n/).slice(1).map((it) => ({ id: (it.match(/^\s+id: (\S+)/m) || [])[1], type: (it.match(/^\s+type: (\S+)/m) || [])[1] }));
  const ids = items.map((it) => it.id);
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dupes.length) problems.push(`Style Settings: ids used twice: ${dupes.join(', ')}`);
  const defaults = new Set([...settings.matchAll(/^\s+default: (\S+)/gm)].map((m) => m[1]));
  const values = [...settings.matchAll(/^\s+value: (\S+)/gm)].map((m) => m[1]);
  const toggles = items.filter((it) => it.type === 'class-toggle').map((it) => it.id);
  for (const cls of [...values, ...toggles]) {
    if (defaults.has(cls)) continue; // the default: plain body rules
    if (!new RegExp(`\\.${cls}(?![\\w-])`).test(css)) problems.push(`Style Settings: .${cls} can be chosen but nothing in theme.css uses it`);
  }

  // 4. icons
  const icons = fs.readdirSync(path.join(root, 'src', 'icons')).filter((f) => f.endsWith('.svg')).map((f) => f.slice(0, -4));
  const used = new Set(CHECKBOXES.map((c) => c.icon));
  for (const i of used) if (!icons.includes(i)) problems.push(`icon ${i}.svg is missing from src/icons`);
  for (const i of icons) if (!used.has(i)) problems.push(`src/icons/${i}.svg isn't used by any checkbox`);
  if (/metadata|xmlns%3A(?!svg)/i.test(css)) problems.push('an icon in theme.css still has metadata');

  // 5. shared values (palettes.css is generated, so it is left out)
  problems.push(...sharedValueProblems(css.replace(read('src/palettes.css').trim(), '')));

  return { problems, notes };
}

/** Colours, tints and rounding written as numbers instead of from the palette and the shared values. */
export function sharedValueProblems(own) {
  const problems = [];
  const code = own.replace(/\/\*[\s\S]*?\*\//g, '');
  const hex = code.match(/#[0-9a-f]{3,8}\b|rgba?\(\s*\d/gi);
  if (hex) problems.push(`colours written directly instead of from the palette: ${[...new Set(hex)].join(', ')}`);
  const tints = [...code.matchAll(/color-mix\([^;]*?\s(\d+(?:\.\d+)?%)/g)].map((m) => m[1]);
  if (tints.length) problems.push(`color-mix strengths written as numbers instead of --nwt-tint-* or --nwt-hover-mix: ${[...new Set(tints)].join(', ')}`);
  const radii = [...code.matchAll(/border-radius:\s*([^;]+);/g)].map((m) => m[1].trim()).filter((v) => !/^(var\(--[\w-]+\)\s*)+$/.test(v) && v !== '50%');
  if (radii.length) problems.push(`rounding written as numbers instead of --radius-* (or 50%): ${[...new Set(radii)].join(', ')}`);
  return problems;
}

/** The class names from Obsidian's own pages the theme's selectors depend on, with how often each is used. */
export function obsidianSelectors() {
  const own = read('theme.css').replace(read('src/palettes.css').trim(), '').replace(/\/\*[\s\S]*?\*\//g, '');
  const count = new Map();
  for (const sel of own.match(/^[^{}@/*\n][^{}]*(?=\{)/gm) || []) {
    for (const m of sel.matchAll(/\.((?!nwt-|nd-|theme-)[a-zA-Z][\w-]*)|\[(data-[\w-]+)/g)) {
      const k = m[1] ? `.${m[1]}` : `[${m[2]}]`;
      count.set(k, (count.get(k) || 0) + 1);
    }
  }
  return [...count].sort((a, b) => b[1] - a[1]);
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) {
  if (process.argv.includes('--selectors')) {
    console.log('Parts of Obsidian\'s pages the theme relies on (check after an Obsidian update):');
    for (const [k, n] of obsidianSelectors()) console.log(`  ${k.padEnd(34)} ${n}`);
    process.exit(0);
  }
  const { problems, notes } = checks();
  for (const n of notes) console.log(`note: ${n}`);
  for (const p of problems) console.log(`problem: ${p}`);
  console.log(problems.length ? `${problems.length} problem(s)` : 'check passed');
  process.exit(problems.length ? 1 : 0);
}
