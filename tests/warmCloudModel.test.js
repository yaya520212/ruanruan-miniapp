import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import * as warmCloudModel from '../src/utils/warmCloudModel.js';

const {
  WARM_CLOUD_ROUND_MS,
  abandonWarmCloudRound,
  formatWarmCloudExactProgress,
  getWarmCloudRoundSnapshot,
  pauseWarmCloudRound,
  releaseWarmCloud,
  resumeWarmCloudRound,
  startWarmCloudRound,
} = warmCloudModel;

const baseJournal = () => ({
  dateKey: '2026-09-01',
  entries: [],
  releasedCloudsCount: 0,
  warmCloudRound: null,
});

test('one warm-cloud round matures after thirty real minutes and then stops accumulating', () => {
  const started = startWarmCloudRound(baseJournal(), 1_000);
  const almostReady = getWarmCloudRoundSnapshot(started, 1_000 + WARM_CLOUD_ROUND_MS - 1);
  const ready = getWarmCloudRoundSnapshot(started, 1_000 + WARM_CLOUD_ROUND_MS);
  const returnedHoursLater = getWarmCloudRoundSnapshot(started, 1_000 + WARM_CLOUD_ROUND_MS + 7_200_000);

  assert.equal(almostReady.status, 'running');
  assert.equal(almostReady.remainingMs, 1);
  assert.equal(ready.status, 'ready');
  assert.equal(ready.elapsedMs, WARM_CLOUD_ROUND_MS);
  assert.equal(returnedHoursLater.status, 'ready');
  assert.equal(returnedHoursLater.elapsedMs, WARM_CLOUD_ROUND_MS);
  assert.equal(returnedHoursLater.pendingClouds, 1);
  assert.equal(returnedHoursLater.releasedClouds, 0);
});

test('Ruanruan can explain the exact progress without putting a minute counter under the cup', () => {
  const started = startWarmCloudRound(baseJournal(), 1_000);
  const growing = getWarmCloudRoundSnapshot(started, 1_000 + 12 * 60_000 + 36_000);
  const paused = getWarmCloudRoundSnapshot(pauseWarmCloudRound(started, 1_000 + 12 * 60_000 + 36_000), 9_999_999);

  assert.equal(formatWarmCloudExactProgress(growing), '已经积了 12 分 36 秒，还差 17 分 24 秒凝成一朵云。');
  assert.equal(formatWarmCloudExactProgress(paused), '暂停在 12 分 36 秒，还差 17 分 24 秒凝成一朵云。');
});

test('pausing freezes the round, resuming continues it, and only a paused round can be abandoned', () => {
  const started = startWarmCloudRound(baseJournal(), 10_000);
  const paused = pauseWarmCloudRound(started, 10_000 + 8 * 60_000);
  const stillPaused = getWarmCloudRoundSnapshot(paused, 10_000 + 80 * 60_000);

  assert.equal(stillPaused.status, 'paused');
  assert.equal(stillPaused.elapsedMs, 8 * 60_000);
  assert.equal(abandonWarmCloudRound(started), started);
  assert.equal(abandonWarmCloudRound(paused).warmCloudRound, null);

  const resumed = resumeWarmCloudRound(paused, 20_000_000);
  const ready = getWarmCloudRoundSnapshot(resumed, 20_000_000 + 22 * 60_000);
  assert.equal(ready.status, 'ready');
});

test('a full cloud does not count until a non-empty reflection releases it', () => {
  const started = startWarmCloudRound(baseJournal(), 1_000);
  const readyAt = 1_000 + WARM_CLOUD_ROUND_MS;

  assert.equal(releaseWarmCloud(started, '   ', readyAt).ok, false);
  assert.equal(releaseWarmCloud(started, '过早领取', readyAt - 1).ok, false);

  const released = releaseWarmCloud(started, '把开场的四格说明重新画顺了。', readyAt);
  assert.equal(released.ok, true);
  assert.equal(released.journal.releasedCloudsCount, 1);
  assert.equal(released.journal.warmCloudRound, null);
  assert.equal(released.entry.durationMinutes, 30);
  assert.equal(released.entry.rawText, '把开场的四格说明重新画顺了。');
  assert.equal(released.entry.kind, 'cloudReflection');
  assert.equal(released.journal.cloudBalance, 1);

  const duplicate = releaseWarmCloud(released.journal, '再领一次', readyAt + 1);
  assert.equal(duplicate.ok, false);
  assert.equal(duplicate.journal.releasedCloudsCount, 1);
});

test('a cloud reflection records when the reflection was written, not a false focus-time range', () => {
  const roundStartedAt = Date.parse('2026-09-01T18:13:00+08:00');
  const reflectedAt = Date.parse('2026-09-01T20:56:00+08:00');
  const started = startWarmCloudRound(baseJournal(), roundStartedAt);
  const released = releaseWarmCloud(started, '回来复盘并播撒这一朵云。', reflectedAt);

  assert.equal(released.ok, true);
  assert.equal(released.entry.startTime, '20:56');
  assert.equal(released.entry.endTime, '');
  assert.equal(released.entry.durationMinutes, 30);
  assert.equal(released.entry.roundStartedAt, new Date(roundStartedAt).toISOString());
  assert.equal(released.entry.recordedAt, new Date(reflectedAt).toISOString());
});

test('a legacy feedback balance becomes spendable clouds without keeping the old currency field', () => {
  const legacy = {
    ...startWarmCloudRound(baseJournal(), 1_000),
    feedbackCredits: 2,
  };
  const released = releaseWarmCloud(legacy, '把旧的批注机会换成云朵。', 1_000 + WARM_CLOUD_ROUND_MS);

  assert.equal(released.ok, true);
  assert.equal(released.journal.cloudBalance, 3);
  assert.equal(Object.hasOwn(released.journal, 'feedbackCredits'), false);
});

test('the website uses the calibrated cup layers and the current four-step ritual copy', () => {
  const appSource = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const cssSource = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

  assert.match(appSource, /warm-cloud-cup-base-v1\.png/);
  assert.match(appSource, /warm-cloud-ready-overlay-v1\.png/);
  assert.match(appSource, /className="warm-cloud-cup-base"/);
  assert.match(appSource, /className="warm-cloud-ready-layer"/);
  assert.doesNotMatch(appSource, /warm-cloud-coaster|warm-cloud-progress|formatWarmCloudProgress/);
  assert.match(appSource, /formatWarmCloudExactProgress\(warmCloudSnapshot\)/);
  assert.match(appSource, /写好了，播撒这朵云/);
  assert.match(appSource, /暖云杯半小时凝云/);
  assert.match(appSource, /写复盘并播撒/);
  assert.match(appSource, /云端笔/);
  assert.doesNotMatch(appSource, /云端神笔/);
  assert.match(appSource, /云端回应/);
  assert.match(appSource, /✦ \{cloudBalance\}/);
  assert.doesNotMatch(appSource, /可用云朵|请软软贴贴/);
  assert.doesNotMatch(appSource, /软软批注|批注机会|pencil-reward-star|★ \{feedbackCredits\}/);
  assert.doesNotMatch(appSource, /云朵闹钟|六十格凝成一朵云/);
  assert.match(cssSource, /\.warm-cloud-cup-companion/);
  assert.match(cssSource, /\.warm-cloud-ready-layer/);
  assert.match(cssSource, /\.warm-cloud-vapor/);
  assert.doesNotMatch(cssSource, /\.warm-cloud-coaster|\.warm-cloud-progress/);
});

test('poking Ruanruan teaches one stable gesture then stays independent from live cup state', () => {
  const appSource = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const pokeBlock = appSource.match(/const pokeEraser = \(\) => \{[\s\S]*?\n  \};/)?.[0] || '';

  assert.match(pokeBlock, /resolveRuanruanPokeLine\(false, lineIndex\)/);
  assert.match(pokeBlock, /resolveRuanruanPokeLine\(true, current\)/);
  assert.match(appSource, /bubbleText \|\| RUANRUAN_POKE_LINES\[lineIndex\]/);
  assert.doesNotMatch(pokeBlock, /warmCloudSnapshot\.status/);
  assert.doesNotMatch(pokeBlock, /暂停|杯口|开启一个水争气/);
});

test('clicking the cup speaks through Ruanruan without opening a bottom status sheet', () => {
  const appSource = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const cssSource = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

  assert.match(appSource, /const explainWarmCloud = \(\) =>/);
  assert.match(appSource, /className="warm-cloud-dialog-actions"/);
  assert.match(appSource, /className="warm-cloud-reflection/);
  assert.doesNotMatch(appSource, /WarmCloudSheet|showWarmCloudSheet|warm-cloud-sheet/);
  assert.doesNotMatch(cssSource, /\.warm-cloud-sheet/);
});

test('the desk composition keeps page edges clear with a top pencil, Ruanruan left, and a larger cup right', () => {
  const appSource = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const cssSource = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

  assert.match(appSource, /className={`warm-cloud-cup-companion/);
  assert.match(appSource, /className={`eraser-companion/);
  assert.match(cssSource, /--book-stage-shift:\s*clamp\(42px,\s*calc\(\(100dvh - var\(--book-height\)\) \/ 2 - 30px\),\s*120px\)/s);
  assert.match(cssSource, /\.book-frame[^{]*\{[^}]*transform:\s*translateY\(var\(--book-stage-shift\)\)/s);
  assert.match(cssSource, /\.warm-cloud-cup-companion[^{]*\{[^}]*right:\s*-/s);
  assert.match(cssSource, /\.warm-cloud-cup-companion[^{]*\{[^}]*width:\s*170px/s);
  assert.match(cssSource, /\.eraser-companion[^{]*\{[^}]*left:\s*-6px/s);
  assert.match(cssSource, /--pencil-stage-lift:\s*clamp\(82px,\s*13dvh,\s*110px\)/s);
  assert.match(cssSource, /\.ai-pencil-tool[^{]*\{[^}]*bottom:\s*calc\(100% \+ var\(--pencil-stage-lift\)\)/s);
  assert.match(cssSource, /\.ai-pencil-tool\s+img[^{]*\{[^}]*rotate\(40deg\)[^}]*pointer-events:\s*none/s);
  assert.match(cssSource, /\.eraser-cloud-dialog[^{]*\{[^}]*left:\s*78px/s);
  assert.match(cssSource, /\.eraser-cloud-dialog[^{]*\{[^}]*width:\s*138px/s);
  assert.match(cssSource, /\.eraser-companion\.is-cup \.eraser-cloud-dialog[^{]*\{[^}]*left:\s*64px[^}]*width:\s*155px/s);
});
