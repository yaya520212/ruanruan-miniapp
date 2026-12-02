import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const appSource = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const cssSource = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('cover, title page, preface, introduction, directory and dated journal share the same fixed book frame', () => {
  assert.match(appSource, /function BookFrame/);
  assert.equal((appSource.match(/<BookFrame(?:\s|>)/g) || []).length, 6);
  assert.match(cssSource, /\.book-frame[^{]*\{[^}]*width:\s*var\(--book-width\)[^}]*height:\s*var\(--book-height\)/s);
  assert.match(cssSource, /\.book-shell[^{]*\{[^}]*width:\s*var\(--book-width\)[^}]*height:\s*var\(--book-height\)[^}]*box-shadow:/s);
  assert.match(cssSource, /\.book-viewport[^{]*\{[^}]*width:\s*100%[^}]*height:\s*100%/s);
});

test('a turning sheet carries the visible page content and has a deliberately blank back', () => {
  assert.match(appSource, /function BookTurnLayer\(\{ active, direction, snapshot, underlay \}\)/);
  assert.match(appSource, /dangerouslySetInnerHTML=\{\{ __html: snapshot\.html \}\}/);
  assert.match(appSource, /className="turning-sheet-face turning-sheet-front"/);
  assert.match(appSource, /className="turning-sheet-face turning-sheet-back"/);
  assert.match(cssSource, /\.turning-sheet-face[^{]*\{[^}]*overflow:\s*hidden[^}]*backface-visibility:\s*hidden/s);
  assert.match(cssSource, /\.turning-sheet-back[^{]*\{[^}]*rotateY\(180deg\)/s);
  assert.doesNotMatch(appSource, /turning-sheet-back[^\n]*dangerouslySetInnerHTML/);
});

test('forward turns reveal the incoming page underneath immediately', () => {
  assert.match(
    appSource,
    /if \(direction === 'forward' && useOverlay\) \{[\s\S]*?setTurnSnapshot\(outgoingSnapshot\);[\s\S]*?action\(\);/,
  );
});

test('every page turn resets the book viewport rather than the outer window', () => {
  assert.match(appSource, /function resetBookViewportScroll/);
  assert.match(appSource, /viewport\.scrollTop = 0/);
  assert.doesNotMatch(appSource, /window\.scrollTo\(/);
});

test('backward turns bring the previous leaf from the bound left spine', () => {
  assert.doesNotMatch(cssSource, /\.turning-sheet\.turn-backward[^{]*\{[^}]*transform-origin:\s*right center/s);
  assert.match(cssSource, /@keyframes page-curl-backward\s*\{[^}]*rotateY\(-178deg\)[\s\S]*?rotateY\(0deg\)/s);
  assert.match(appSource, /setTurnUnderlay\(outgoingSnapshot\)/);
  assert.match(appSource, /const incomingSnapshot = captureTurnSnapshot\(\)/);
});

test('inside pages retain visible page-block depth while their content scrolls', () => {
  assert.match(
    cssSource,
    /\.book-shell[^{]*\{[^}]*box-shadow:[^;}]*3px 3px 0[^;}]*7px 7px 0[^;}]*0 28px 48px/s,
  );
  assert.match(cssSource, /\.book-shell::before,[\s\S]*?repeating-linear-gradient/);
  const mobileRules = cssSource.slice(cssSource.indexOf('@media (max-width: 520px)'));
  assert.doesNotMatch(mobileRules, /\.book-viewport[^{]*\{[^}]*(?:width|height):/s);
});

test('desktop preview is constrained to a phone-width testing canvas', () => {
  assert.match(cssSource, /@media \(min-width:\s*700px\)[\s\S]*?\.app-scene[^{]*\{[^}]*width:\s*430px/s);
});

test('the lowered book keeps both page edges free while the pencil joins Ruanruan and the cup above', () => {
  assert.match(
    cssSource,
    /\.cover-layout,\s*\.book-scene[^{]*\{[^}]*display:\s*grid[^}]*place-items:\s*center[^}]*padding:\s*10px/s,
  );
  assert.match(cssSource, /\.book-tools-layer[^{]*\{[^}]*position:\s*absolute/s);
  assert.match(cssSource, /\.ai-pencil-tool,\s*\.daily-todo-tool,\s*\.sound-shell-tool,\s*\.ruanruan-eraser-tool[^{]*\{[^}]*position:\s*absolute/s);
  assert.match(cssSource, /\.book-frame[^{]*\{[^}]*transform:\s*translateY\(var\(--book-stage-shift\)\)/s);
  assert.match(cssSource, /\.ai-pencil-tool[^{]*\{[^}]*left:\s*-20px[^}]*bottom:\s*calc\(100% \+ var\(--pencil-stage-lift\)\)/s);
  assert.match(cssSource, /\.ai-pencil-tool[^{]*\{[^}]*overflow:\s*visible/s);
  assert.match(cssSource, /\.ai-pencil-tool img[^{]*\{[^}]*pointer-events:\s*none/s);
  assert.match(cssSource, /\.warm-cloud-cup-companion[^{]*\{[^}]*right:\s*-28px[^}]*bottom:\s*calc\(100% \+ 2px\)/s);
  assert.match(cssSource, /\.daily-todo-tool[^{]*\{[^}]*right:\s*16px[^}]*bottom:\s*calc\(100% \+ 132px\)[^}]*width:\s*94px/s);
  assert.match(cssSource, /\.eraser-companion[^{]*\{[^}]*left:\s*-6px[^}]*bottom:\s*calc\(100% \+ 20px\)[^}]*width:\s*70px/s);
  assert.match(cssSource, /\.ruanruan-eraser-tool img[^{]*\{[^}]*width:\s*82px[^}]*height:\s*58px/s);
  assert.match(cssSource, /\.ruanruan-eraser-tool[^{]*\{[^}]*position:\s*absolute/s);
  assert.match(cssSource, /\.eraser-cloud-dialog[^{]*\{[^}]*left:\s*78px[^}]*top:\s*-25px/s);
  assert.match(cssSource, /\.turning-sheet[^{]*\{[^}]*top:\s*calc\(50% \+ var\(--book-stage-shift\)\)/s);
});

test('the eraser squash and rebound animation follows the selected half-second jelly sound', () => {
  assert.match(appSource, /setPokeCycle\(\(current\)\s*=>\s*current\s*===\s*'a'\s*\?\s*'b'\s*:\s*'a'\)/);
  assert.match(appSource, /eraser-companion[\s\S]*poke-\$\{pokeCycle\}/s);
  assert.match(cssSource, /animation:\s*eraser-soft-poke-a\s+520ms/);
  assert.match(cssSource, /animation:\s*eraser-soft-poke-b\s+520ms/);
  assert.match(cssSource, /@keyframes eraser-soft-poke-a[\s\S]*scale\(1\.08,\s*0\.86\)[\s\S]*scale\(0\.94,\s*1\.1\)[\s\S]*scale\(1\.025,\s*0\.98\)/s);
  assert.match(cssSource, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
});

test('the transparent eraser asset is not given a second clipped drop shadow', () => {
  const imageRule = cssSource.match(/\.ruanruan-eraser-tool img\s*\{([^}]*)\}/s)?.[1] || '';
  assert.match(imageRule, /filter:\s*none/);
  assert.doesNotMatch(imageRule, /drop-shadow\(/);
});
