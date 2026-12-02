import test from 'node:test';
import assert from 'node:assert/strict';

import * as journalBookModel from '../src/utils/journalBookModel.js';
import { RUANRUAN_SYSTEM_PROMPT } from '../src/utils/aiEngine.js';
import * as soundEffects from '../src/utils/soundEffects.js';

const {
  BOOK_STAGES,
  activateJournalDay,
  buildDirectoryEntries,
  ensureJournalDayForVisit,
  finalizeJournalDay,
  formatJournalPageNumber,
  getAdjacentOpenedPage,
  getJournalDateHeading,
  getNextBookStage,
  normalizeDailyTodos,
  shouldCompleteRibbonPull,
  updateJournalTodo,
  updateJournalDirectoryWord,
} = journalBookModel;

test('a dated page restores its weekday from the date key when legacy display text omitted it', () => {
  assert.deepEqual(getJournalDateHeading('2026-09-01'), {
    date: '9月1日',
    weekday: '星期二',
  });
});

test('the V1 cover, title and preface lead directly to the directory', () => {
  assert.equal(getNextBookStage(BOOK_STAGES.COVER), BOOK_STAGES.TITLE);
  assert.equal(getNextBookStage(BOOK_STAGES.TITLE), BOOK_STAGES.PREFACE);
  assert.equal(getNextBookStage(BOOK_STAGES.PREFACE), BOOK_STAGES.DIRECTORY);
  assert.equal(getNextBookStage(BOOK_STAGES.GUIDE), BOOK_STAGES.DIRECTORY);
});

test('the journal model exposes one gesture resolver for touch and mouse page turns', () => {
  assert.equal(typeof journalBookModel.resolvePageGesture, 'function');
});

test('a left swipe or right-edge tap turns to the next page', () => {
  assert.equal(journalBookModel.resolvePageGesture({ startX: 300, startY: 220, endX: 210, endY: 225, width: 360 }), 'next');
  assert.equal(journalBookModel.resolvePageGesture({ startX: 342, startY: 220, endX: 344, endY: 221, width: 360 }), 'next');
});

test('a right swipe or left-edge tap turns to the previous page', () => {
  assert.equal(journalBookModel.resolvePageGesture({ startX: 80, startY: 220, endX: 165, endY: 216, width: 360 }), 'previous');
  assert.equal(journalBookModel.resolvePageGesture({ startX: 18, startY: 220, endX: 19, endY: 221, width: 360 }), 'previous');
});

test('vertical reading gestures, center taps and controls do not turn pages', () => {
  assert.equal(journalBookModel.resolvePageGesture({ startX: 330, startY: 150, endX: 326, endY: 260, width: 360 }), null);
  assert.equal(journalBookModel.resolvePageGesture({ startX: 180, startY: 220, endX: 182, endY: 221, width: 360 }), null);
  assert.equal(journalBookModel.resolvePageGesture({ startX: 345, startY: 220, endX: 345, endY: 220, width: 360, interactive: true }), null);
});

test('an unopened natural day does not appear in the directory', () => {
  const result = buildDirectoryEntries([
    { dateKey: '2026-08-24', isDawnStarted: true, openedAt: '2026-08-24T08:00:00.000Z', entries: [{ rawText: '有内容的日子' }] },
    { dateKey: '2026-08-25', isDawnStarted: false, entries: [] },
  ]);

  assert.deepEqual(result.map((entry) => entry.dateKey), ['2026-08-24']);
});

test('the first actively opened day becomes page 01 and later days stay consecutive', () => {
  const first = activateJournalDay({ dateKey: '2026-08-25', entries: [{ rawText: '第一篇记录' }] }, [], '2026-08-25T08:00:00.000Z');
  const second = activateJournalDay(
    { dateKey: '2026-08-27', entries: [] },
    [first],
    '2026-08-27T09:00:00.000Z',
  );

  assert.equal(first.pageNumber, 1);
  assert.equal(second.pageNumber, 2);
  assert.equal(formatJournalPageNumber(first.pageNumber), '01');
  assert.equal(formatJournalPageNumber(second.pageNumber), '02');
  assert.equal(first.warmCloudRound, null);
  assert.equal(first.releasedCloudsCount, 0);
});

test('directory entries show sequence, date and a one-word title without steam totals', () => {
  const result = buildDirectoryEntries([
    {
      dateKey: '2026-08-25',
      dateDisplay: '8月25日 星期二',
      isDawnStarted: true,
      openedAt: '2026-08-25T08:00:00.000Z',
      pageNumber: 1,
      totalSteamMinutes: 72,
      entries: [{ rawText: '改简历' }],
    },
  ]);

  assert.equal(result[0].sequence, '01');
  assert.equal(result[0].dateDisplay, '8月25日');
  assert.equal(result[0].title, '初见');
  assert.equal(Object.hasOwn(result[0], 'visiblePageNumber'), false);
  assert.equal(Object.hasOwn(result[0], 'subtitle'), false);
});

test('the first visit on a new date opens exactly that day without inventing missed dates', () => {
  const result = ensureJournalDayForVisit([
    {
      dateKey: '2026-09-01',
      dateDisplay: '9月1日 星期二',
      isDawnStarted: true,
      openedAt: '2026-09-01T08:00:00.000Z',
      pageNumber: 1,
      entries: [{ rawText: '第一篇记录' }],
    },
  ], {
    dateKey: '2026-09-03',
    dateDisplay: '9月3日 星期四',
    isDawnStarted: false,
    entries: [],
  }, '2026-09-03T00:01:00.000Z');

  assert.equal(result.created, true);
  assert.equal(result.journal.dateKey, '2026-09-03');
  assert.equal(result.journal.pageNumber, 2);
  assert.deepEqual(result.journals.map((journal) => journal.dateKey), ['2026-09-01', '2026-09-03']);
});

test('returning on the same date does not duplicate or renumber its page', () => {
  const today = {
    dateKey: '2026-09-03',
    isDawnStarted: true,
    openedAt: '2026-09-03T08:00:00.000Z',
    pageNumber: 4,
    entries: [],
  };
  const result = ensureJournalDayForVisit([today], today, '2026-09-03T12:00:00.000Z');

  assert.equal(result.created, false);
  assert.equal(result.journals.length, 1);
  assert.equal(result.journal.pageNumber, 4);
});

test('directory words stay optional, editable and compact while the first page remains 初见', () => {
  const ordinary = updateJournalDirectoryWord({ dateKey: '2026-09-03', pageNumber: 4 }, ' 兵荒马乱的一天 ');
  const cleared = updateJournalDirectoryWord(ordinary, '   ');
  const first = updateJournalDirectoryWord({ dateKey: '2026-08-25', pageNumber: 1 }, '开张');

  assert.equal(ordinary.directoryWord, '兵荒马乱');
  assert.equal(cleared.directoryWord, '');
  assert.equal(first.directoryWord, undefined);
});

test('a daily cloud note always offers five quiet task spaces', () => {
  const todos = normalizeDailyTodos([
    { text: '  整理报名资料  ', completed: true },
    { text: '' },
  ]);

  assert.equal(todos.length, 5);
  assert.deepEqual(todos[0], { id: 'todo-1', text: '整理报名资料', completed: true });
  assert.deepEqual(todos[1], { id: 'todo-2', text: '', completed: false });
  assert.equal(todos[4].id, 'todo-5');
});

test('daily cloud-note tasks edit and check themselves inside the dated journal', () => {
  const journal = { dateKey: '2026-09-04', todos: normalizeDailyTodos() };
  const written = updateJournalTodo(journal, 1, { text: '做半小时小程序' });
  const checked = updateJournalTodo(written, 1, { completed: true });
  const cleared = updateJournalTodo(checked, 1, { text: '   ' });

  assert.equal(written.todos[1].text, '做半小时小程序');
  assert.equal(checked.todos[1].completed, true);
  assert.deepEqual(cleared.todos[1], { id: 'todo-2', text: '', completed: false });
  assert.equal(updateJournalTodo(journal, 8, { text: '越界' }), journal);
});

test('the first page cannot turn backward before page 01', () => {
  const journals = [
    { dateKey: '2026-08-25', isDawnStarted: true, pageNumber: 1, entries: [{ rawText: '甲' }] },
    { dateKey: '2026-08-27', isDawnStarted: true, pageNumber: 2, entries: [{ rawText: '乙' }] },
  ];

  assert.equal(getAdjacentOpenedPage(journals, '2026-08-25', -1), null);
  assert.equal(getAdjacentOpenedPage(journals, '2026-08-25', 1).dateKey, '2026-08-27');
});

test('evening signature removes temporary AI replies and keeps the factual record', () => {
  const finalized = finalizeJournalDay({
    dateKey: '2026-08-25',
    isDawnStarted: true,
    pageNumber: 1,
    entries: [
      {
        id: 'entry-1',
        rawText: '改完简历里的项目经历',
        durationMinutes: 68,
        liveReply: '总算写顺了。小云子刚才可没替你着急。',
      },
    ],
  }, {
    signedAt: '2026-08-25T20:00:00.000Z',
    summary: '修改了简历中的项目经历，共记录 68 分钟。',
  });

  assert.equal(finalized.isSunsetFinished, true);
  assert.equal(finalized.entries[0].rawText, '改完简历里的项目经历');
  assert.equal(Object.hasOwn(finalized.entries[0], 'liveReply'), false);
  assert.equal(finalized.eveningSummary, '修改了简历中的项目经历，共记录 68 分钟。');
});

test('evening signature completes only after the ribbon crosses the pull threshold', () => {
  assert.equal(shouldCompleteRibbonPull(695, 780), true);
  assert.equal(shouldCompleteRibbonPull(695, 730), false);
});

test('Ruanruan prompt carries the confirmed relationship instead of the old generic companion persona', () => {
  assert.match(RUANRUAN_SYSTEM_PROMPT, /本云从人间捡到了一只不太省心的人类/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /一律自称“本云”/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /臭人类/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /臭宝/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /正文/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /一个括号段/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /80 到 140/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /100 到 180/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /低落/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /危机/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /不能用“愿意记录|不能用“肯记录/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /recordedMinutes[\s\S]*不得主动提起/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /用户没有问办法[\s\S]*不要给行动建议/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /没有提供原因[\s\S]*不要擅自解释/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /不能把自我怀疑夸成/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /页边的一次回应[\s\S]*不是答疑/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /括号只能写软软此刻/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /用户没有提到未来[\s\S]*不谈“明天”“下次”/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /输出前在心里检查/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /不需要找梗、设计笑点/);
  assert.match(RUANRUAN_SYSTEM_PROMPT, /轻松感来自这个视角/);
  assert.doesNotMatch(RUANRUAN_SYSTEM_PROMPT, /主要使用普通的“我”|20 到 55/);
});

test('page turns use the user-provided book sound as the primary recording', () => {
  assert.equal(soundEffects.PAGE_TURN_SOUND_PATHS?.[0], '/sounds/book-flip-user.mp3');
});
