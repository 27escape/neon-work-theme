#!/usr/bin/env node
/* Builds theme.css from src/: the parts in name order (00-settings, palettes, 20-obsidian, 30-layout…), then the
 * alternative checkboxes, speech bubbles and folder colours made here from the tables below and the Lucide icons in src/icons.
 * src/palettes.css comes from the Neon Work plugin repo: node tools/palettes.mjs --theme ../neon-work-theme/src/palettes.css
 * Run: node tools/build.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// fileURLToPath, not URL.pathname: a path with spaces stays readable (%20 isn't a folder name)
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'src');

// ---- alternative checkboxes: the character between the brackets, the icon, its colour, and how the text looks
// text: 'strike' (crossed out and faint), 'faint', or normal
export const CHECKBOXES = [
  { ch: '!', icon: 'circle-alert', colour: 'var(--nd-danger)', label: 'Important' },
  { ch: '-', icon: 'minus', colour: 'var(--nd-faint)', label: 'Cancelled', text: 'strike' },
  { ch: '/', icon: 'loader-circle', colour: 'var(--nd-accent)', label: 'In progress' },
  { ch: '?', icon: 'circle-help', colour: 'var(--nd-info)', label: 'Question' },
  { ch: '*', icon: 'star', colour: 'var(--nd-warn)', label: 'Star' },
  { ch: '~', icon: 'infinity', colour: 'var(--nd-muted)', label: 'Paused, maybe never', text: 'faint' },
  { ch: '>', icon: 'arrow-right', colour: 'var(--nd-info)', label: 'Moved on (rescheduled)', text: 'faint' },
  { ch: '<', icon: 'calendar-clock', colour: 'var(--nd-info)', label: 'Scheduled' },
  { ch: 'n', icon: 'file-text', colour: 'var(--nd-info)', label: 'Note' },
  { ch: 'l', icon: 'map-pin', colour: 'var(--nd-danger)', label: 'Location' },
  { ch: 'i', icon: 'info', colour: 'var(--nd-info)', label: 'Information' },
  { ch: 'I', icon: 'lightbulb', colour: 'var(--nd-warn)', label: 'Idea' },
  { ch: 'S', icon: 'dollar-sign', colour: 'var(--nd-go)', label: 'Amount' },
  { ch: 'p', icon: 'thumbs-up', colour: 'var(--nd-go)', label: 'Pro' },
  { ch: 'c', icon: 'thumbs-down', colour: 'var(--nd-danger)', label: 'Con' },
  { ch: 'b', icon: 'bookmark', colour: 'var(--nd-accent)', label: 'Bookmark' },
  { ch: '"', icon: 'quote', colour: 'var(--nd-muted)', label: 'Quote' },
  { ch: 'u', icon: 'arrow-up', colour: 'var(--nd-go)', label: 'Up' },
  { ch: 'd', icon: 'arrow-down', colour: 'var(--nd-danger)', label: 'Down' },
  { ch: 'w', icon: 'trophy', colour: 'var(--nd-warn)', label: 'Win' },
  { ch: 'k', icon: 'key', colour: 'var(--nd-warn)', label: 'Key' },
  { ch: 'f', icon: 'flame', colour: 'var(--nd-danger)', label: 'Fire' },
];
// colours used in turn: the speech bubbles [0] to [9] (one per speaker) and the folder colours (one per top-level folder)
export const SERIES = ['var(--nd-accent)', 'var(--nd-info)', 'var(--nd-go)', 'var(--nd-warn)', 'var(--nd-cat-school)', 'var(--nd-cat-admin)', 'var(--nd-cat-operations)', 'var(--nd-cat-over)', 'var(--nd-link)', 'var(--nd-cat-break)'];

/** An icon as a data: URL for a CSS mask (strokes in black, so the mask is opaque where they are). */
export function iconUrl(name) {
  const svg = fs
    .readFileSync(path.join(src, 'icons', `${name}.svg`), 'utf8')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<metadata[\s\S]*?<\/metadata>/g, '') // file copies can gain provenance metadata: never in the theme
    .replace(/\s+xmlns:\w+="[^"]*"/g, '')
    .replace(/\s*class="[^"]*"/, '')
    .replace(/currentColor/g, 'black')
    .replace(/\s+/g, ' ')
    .trim();
  return `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}")`;
}
/** The attribute selector value for a character (quotes and backslashes escaped). */
const attr = (ch) => ch.replace(/\\/g, '\\\\').replace(/"/g, '\\"');

/** Every place Obsidian draws a task's checkbox for a character: reading view and the editor (Live Preview). */
const boxes = (ch, extra = '') => {
  const a = attr(ch);
  return [`input[data-task="${a}"]:checked${extra}`, `li[data-task="${a}"] > input:checked${extra}`, `li[data-task="${a}"] > p > input:checked${extra}`, `.HyperMD-task-line[data-task="${a}"] input.task-list-item-checkbox:checked${extra}`];
};
const lines = (ch) => {
  const a = attr(ch);
  return [`.markdown-rendered li.task-list-item[data-task="${a}"]`, `.markdown-source-view.mod-cm6 .HyperMD-task-line[data-task="${a}"]`];
};
const off = (cls, sels) => sels.map((s) => `body:not(.${cls}) ${s}`).join(',\n');

export function checkboxCss() {
  const out = ['/* ---- alternative checkboxes (made by tools/build.mjs) ---- */'];
  const all = CHECKBOXES.flatMap((c) => boxes(c.ch));
  out.push(`${off('nwt-no-checkboxes', all)} {\n  background-color: transparent;\n  border-color: transparent;\n}`);
  out.push(`${off('nwt-no-checkboxes', CHECKBOXES.flatMap((c) => boxes(c.ch, '::after')))} {\n  content: "";\n  top: -1px;\n  left: -1px;\n  width: calc(100% + 2px);\n  height: calc(100% + 2px);\n  -webkit-mask-image: var(--nwt-icon);\n  mask-image: var(--nwt-icon);\n  -webkit-mask-size: 100% 100%;\n  mask-size: 100% 100%;\n  -webkit-mask-repeat: no-repeat;\n  mask-repeat: no-repeat;\n  background-color: var(--nwt-icon-colour);\n  transform: none;\n}`);
  for (const c of CHECKBOXES) out.push(`/* [${c.ch}] ${c.label} */\n${boxes(c.ch).join(',\n')} {\n  --nwt-icon: ${iconUrl(c.icon)};\n  --nwt-icon-colour: ${c.colour};\n}`);
  // the text: only [x] and [-] are crossed out; [>] is faint; the others read as normal text
  const plain = CHECKBOXES.filter((c) => !c.text).flatMap((c) => lines(c.ch));
  out.push(`${off('nwt-no-checkboxes', plain)} {\n  text-decoration: none;\n  color: var(--text-normal);\n}`);
  const faint = CHECKBOXES.filter((c) => c.text === 'faint').flatMap((c) => lines(c.ch));
  out.push(`${off('nwt-no-checkboxes', faint)} {\n  text-decoration: none;\n  color: var(--text-faint);\n}`);
  const strike = CHECKBOXES.filter((c) => c.text === 'strike').flatMap((c) => lines(c.ch));
  out.push(`${off('nwt-no-checkboxes', strike)} {\n  text-decoration: line-through;\n  color: var(--text-faint);\n}`);
  return out.join('\n');
}

export function bubbleCss() {
  const out = ['/* ---- speech bubbles: [0] to [9] (made by tools/build.mjs) ---- */'];
  const digits = [...'0123456789'];
  const read = digits.map((d) => `.markdown-rendered li.task-list-item[data-task="${d}"]`);
  const edit = digits.map((d) => `.markdown-source-view.mod-cm6 .HyperMD-task-line[data-task="${d}"]`);
  // reading view: the item is a bubble with the speaker's number in a badge; odd numbers on the right
  out.push(`${off('nwt-no-bubbles', read)} {\n  list-style: none;\n  position: relative;\n  width: fit-content;\n  max-width: 80%;\n  margin: 0.45em 0 0.45em 2.4em;\n  padding: 0.45em 0.9em;\n  border-radius: var(--nwt-radius-bubble) var(--nwt-radius-bubble) var(--nwt-radius-bubble) var(--nwt-radius-tail);\n  background: color-mix(in srgb, var(--nwt-speaker) var(--nwt-tint-soft), var(--background-primary));\n  border: 1px solid color-mix(in srgb, var(--nwt-speaker) var(--nwt-tint-strong), transparent);\n  color: var(--text-normal);\n  text-decoration: none;\n}`);
  out.push(`${off('nwt-no-bubbles', read.map((s) => `${s} > input.task-list-item-checkbox`))} {\n  display: none;\n}`);
  out.push(`${off('nwt-no-bubbles', read.map((s) => `${s}::before`))} {\n  content: attr(data-task);\n  position: absolute;\n  left: -2.2em;\n  bottom: 0;\n  width: 1.7em;\n  height: 1.7em;\n  border-radius: 50%;\n  display: grid;\n  place-items: center;\n  font: var(--font-semibold) 0.8em/1 var(--font-interface);\n  color: var(--background-primary);\n  background: var(--nwt-speaker);\n}`);
  const odd = digits.filter((d) => +d % 2).map((d) => `.markdown-rendered li.task-list-item[data-task="${d}"]`);
  out.push(`${off('nwt-no-bubbles', odd)} {\n  margin-left: auto;\n  margin-right: 2.4em;\n  border-radius: var(--nwt-radius-bubble) var(--nwt-radius-bubble) var(--nwt-radius-tail) var(--nwt-radius-bubble);\n}`);
  out.push(`${off('nwt-no-bubbles', odd.map((s) => `${s}::before`))} {\n  left: auto;\n  right: -2.2em;\n}`);
  // the editor: a tinted line, and the checkbox shows the speaker's number
  out.push(`${off('nwt-no-bubbles', edit)} {\n  background: color-mix(in srgb, var(--nwt-speaker) var(--nwt-tint-soft), transparent);\n  border-radius: var(--radius-m);\n  text-decoration: none;\n  color: var(--text-normal);\n}`);
  const ebox = edit.map((s) => `${s} input.task-list-item-checkbox`);
  out.push(`${off('nwt-no-bubbles', ebox)} {\n  background-color: var(--nwt-speaker);\n  border-color: transparent;\n  border-radius: 50%;\n}`);
  out.push(`${off('nwt-no-bubbles', ebox.map((s) => `${s}::after`))} {\n  -webkit-mask-image: none;\n  mask-image: none;\n  background: none;\n  content: attr(data-task);\n  position: absolute;\n  inset: 0;\n  display: grid;\n  place-items: center;\n  font: var(--font-semibold) 0.7em/1 var(--font-interface);\n  color: var(--background-primary);\n  transform: none;\n}`);
  digits.forEach((d, i) => out.push(`.markdown-rendered li.task-list-item[data-task="${d}"], .markdown-source-view.mod-cm6 .HyperMD-task-line[data-task="${d}"] {\n  --nwt-speaker: ${SERIES[i]};\n}`));
  return out.join('\n');
}

/** Folder colours (1.1): each top-level folder in the file explorer takes the next of the SERIES colours (cycling
 *  every ten); its subfolders and indent lines share it. Names: coloured folder names; blocks: the whole folder on a
 *  tint of its colour as well. Style Settings: nwt-folders-off / -names (the default) / -blocks. */
export function folderCss() {
  const top = '.nav-files-container > div > .nav-folder';
  const on = ['body:not(.nwt-folders-off)'];
  const out = ['/* ---- folder colours (made by tools/build.mjs) ---- */'];
  SERIES.forEach((c, i) => out.push(`${top}:nth-child(10n + ${i + 1} of .nav-folder) {\n  --nwt-folder: ${c};\n}`));
  out.push(`${on} ${top} {\n  --nav-indentation-guide-color: color-mix(in srgb, var(--nwt-folder) var(--nwt-tint-strong), transparent);\n}`);
  out.push(`${on} ${top} .nav-folder-title,\n${on} ${top} .nav-folder-title .nav-folder-collapse-indicator,\n${on} ${top} .nav-folder-title .collapse-icon {\n  color: var(--nwt-folder);\n}`);
  out.push(`${on} ${top} .nav-folder-title:hover,\n${on} ${top} .nav-folder-title.is-active {\n  background-color: color-mix(in srgb, var(--nwt-folder) var(--nwt-tint-soft), transparent);\n  color: var(--nwt-folder);\n}`);
  out.push(`${on} ${top} > .nav-folder-title {\n  font-weight: var(--font-semibold);\n}`);
  // blocks: the whole top-level folder on a tint of its colour
  out.push(`body.nwt-folders-blocks ${top} {\n  background-color: color-mix(in srgb, var(--nwt-folder) var(--nwt-tint-subtle), transparent);\n  border-radius: var(--radius-m);\n  margin-block: var(--size-2-1);\n}`);
  out.push(`body.nwt-folders-blocks ${top} > .nav-folder-children {\n  padding-bottom: var(--size-2-2);\n}`);
  return out.join('\n');
}

/** The source parts in build order: 00-settings, palettes, 20-obsidian, 30-layout… */
export function cssParts() {
  return fs
    .readdirSync(src)
    .filter((f) => f.endsWith('.css'))
    .sort((a, b) => (a === 'palettes.css' ? '10' : a).localeCompare(b === 'palettes.css' ? '10' : b));
}

/** theme.css as the build makes it (tools/check.mjs compares it with the file). */
export function buildCss() {
  const parts = cssParts();
  if (!parts.includes('palettes.css')) throw new Error('src/palettes.css is missing: make it with the plugin repo’s tools/palettes.mjs --theme');
  return [...parts.map((f) => fs.readFileSync(path.join(src, f), 'utf8').trim()), checkboxCss(), bubbleCss(), folderCss()].join('\n\n') + '\n';
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) {
  const css = buildCss();
  fs.writeFileSync(path.join(root, 'theme.css'), css);
  console.log(`theme.css: ${cssParts().join(', ')} + checkboxes + bubbles + folders (${Math.round(css.length / 1024)} KB)`);
}
