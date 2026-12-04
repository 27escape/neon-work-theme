// The theme's tests: node --test test/*.test.mjs (tools/release.sh and the release workflow run them too)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CHECKBOXES, SERIES, checkboxCss, bubbleCss, folderCss, buildCss } from '../tools/build.mjs';
import { checks, sharedValueProblems, obsidianSelectors } from '../tools/check.mjs';

test('tools/check.mjs finds no problems in the theme', () => {
  const { problems } = checks();
  assert.deepEqual(problems, []);
});

test('theme.css is what the build makes (run node tools/build.mjs after changing src/)', () => {
  assert.equal(buildCss(), fs.readFileSync('theme.css', 'utf8'));
});

test('every alternative checkbox has its own character, an icon and a palette colour', () => {
  const chars = CHECKBOXES.map((c) => c.ch);
  assert.equal(new Set(chars).size, chars.length);
  const css = checkboxCss();
  for (const c of CHECKBOXES) {
    assert.ok(fs.existsSync(`src/icons/${c.icon}.svg`), c.icon);
    assert.match(c.colour, /^var\(--nd-[\w-]+\)$/, `[${c.ch}] colour comes from the palette`);
    assert.ok(css.includes(`[data-task="${c.ch.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"]`), `[${c.ch}] has rules`);
  }
});

test('speech bubbles cover [0] to [9]; folders and bubbles share the ten SERIES colours', () => {
  assert.equal(SERIES.length, 10);
  const css = bubbleCss();
  for (const d of '0123456789') assert.ok(css.includes(`[data-task="${d}"]`), d);
  const folders = folderCss();
  SERIES.forEach((c, i) => assert.ok(folders.includes(`:nth-child(10n + ${i + 1} of .nav-folder) {\n  --nwt-folder: ${c};`)));
});

test('the shared-values check catches colours, tints and rounding written as numbers', () => {
  assert.deepEqual(sharedValueProblems('a { color: var(--nd-text); border-radius: var(--radius-m); background: color-mix(in srgb, var(--nd-go) var(--nwt-tint-soft), transparent); }'), []);
  assert.deepEqual(sharedValueProblems('a { border-radius: 50%; } /* #fff in a comment is fine */'), []);
  const found = sharedValueProblems('a { color: #c53c48; background: rgba(0, 0, 0, 0.5); border-radius: 14px 4px; background: color-mix(in srgb, red 16%, transparent); }');
  assert.equal(found.length, 3);
  assert.match(found[0], /#c53c48/);
  assert.match(found[1], /16%/);
  assert.match(found[2], /14px 4px/);
});

test('the list of Obsidian page parts the theme relies on leaves out its own classes and comments', () => {
  const names = obsidianSelectors().map(([k]) => k);
  assert.ok(names.includes('.nav-folder') && names.includes('.HyperMD-task-line') && names.includes('[data-task]'));
  assert.ok(!names.some((k) => /^\.(nwt-|nd-|theme-)|^\.(css|mjs|com)$/.test(k)), names.join(' '));
});
