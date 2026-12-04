#!/usr/bin/env node
/* Checks theme.css against a copy of the parts of Obsidian's pages it styles (test/fixtures/obsidian.html), in a real
 * browser: folder colours, the alternative checkboxes and speech bubbles in Reading view and the editor, and the
 * Style Settings switches that turn them off. If an Obsidian update changes how it builds those parts, refresh the
 * page (how: at its top) and run this: what no longer matches shows here. A development check only.
 *   npm install --no-save playwright && npx playwright install chromium && node tools/dom-check.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

let playwright;
try {
  playwright = await import('playwright');
} catch {
  console.log('Playwright isn\'t installed here: npm install --no-save playwright && npx playwright install chromium');
  process.exit(2);
}
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const page0 = fs.readFileSync(path.join(root, 'test', 'fixtures', 'obsidian.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'theme.css'), 'utf8');

const browser = await playwright.chromium.launch();
const page = await browser.newPage();
await page.setContent(page0.replace('</head>', `<style>${css.replace(/<\/style/gi, '<\\/style')}</style></head>`));

/** What the theme did to the page, measured in the browser. */
const measure = () =>
  page.evaluate(() => {
    const q = (k) => document.querySelector(`[data-check="${k}"]`);
    const cs = (el, pseudo) => getComputedStyle(el, pseudo || null);
    const bodyVar = (v) => {
      const probe = document.body.appendChild(document.createElement('i'));
      probe.style.color = `var(${v})`;
      const c = getComputedStyle(probe).color;
      probe.remove();
      return c;
    };
    const box = (k) => q(k).querySelector('input');
    return {
      accent: bodyVar('--nd-accent'),
      info: bodyVar('--nd-info'),
      danger: bodyVar('--nd-danger'),
      folder1: cs(q('folder-1').querySelector('.nav-folder-title')).color,
      folder2: cs(q('folder-2').querySelector('.nav-folder-title')).color,
      readIcon: cs(box('read-important'), '::after').maskImage,
      readIconColour: cs(box('read-important'), '::after').backgroundColor,
      editIcon: cs(box('edit-important'), '::after').maskImage,
      bubble1Right: cs(q('read-speaker-1')).marginRight,
      bubble1Bg: cs(q('read-speaker-1')).backgroundColor,
      bubble2Left: cs(q('read-speaker-2')).marginLeft,
      bubbleBadge: cs(q('read-speaker-1'), '::before').content,
      editBubbleBg: cs(q('edit-speaker-1')).backgroundColor,
      bubbleBox: cs(box('read-speaker-1')).display,
    };
  });

const problems = [];
const expect = (ok, what) => ok || problems.push(what);
const on = await measure();
expect(on.folder1 === on.accent, `the first top-level folder isn't in the first folder colour (${on.folder1}, expected ${on.accent})`);
expect(on.folder2 === on.info, `the second top-level folder isn't in the second folder colour (${on.folder2}, expected ${on.info})`);
expect(on.readIcon.startsWith('url('), 'Reading view: the [!] checkbox has no icon');
expect(on.readIconColour === on.danger, `Reading view: the [!] icon isn't red (${on.readIconColour}, expected ${on.danger})`);
expect(on.editIcon.startsWith('url('), 'editor: the [!] checkbox has no icon');
expect(on.bubble1Right !== '0px' && on.bubble1Bg !== 'rgba(0, 0, 0, 0)', 'Reading view: [1] isn\'t a speech bubble on the right');
expect(on.bubble2Left !== '0px', 'Reading view: [2] isn\'t a speech bubble on the left');
expect(on.bubbleBadge === '"1"', `Reading view: the [1] bubble has no speaker badge (${on.bubbleBadge})`);
expect(on.bubbleBox === 'none', 'Reading view: the [1] bubble still shows its checkbox');
expect(on.editBubbleBg !== 'rgba(0, 0, 0, 0)', 'editor: the [1] line isn\'t tinted');

// the Style Settings switches turn them off again
await page.evaluate(() => document.body.classList.add('nwt-no-checkboxes', 'nwt-no-bubbles', 'nwt-folders-off'));
const off = await measure();
expect(off.readIcon === 'none' && off.editIcon === 'none', 'Plain checkboxes: the icons are still there');
expect(off.bubble1Bg === 'rgba(0, 0, 0, 0)' && off.bubbleBox !== 'none', 'No speech bubbles: [1] is still a bubble');
// (only when the colours worked in the first place: otherwise there is nothing for Off to undo)
if (on.folder1 === on.accent) expect(off.folder1 !== on.folder1, 'Folder colours Off: the folder is still coloured');

await browser.close();
for (const p of problems) console.log(`problem: ${p}`);
console.log(problems.length ? `${problems.length} problem(s)` : 'dom check passed: folders, checkboxes and bubbles all styled, and all three switches work');
process.exit(problems.length ? 1 : 0);
