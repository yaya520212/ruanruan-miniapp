import test from 'node:test';
import assert from 'node:assert/strict';

import {
  addQuickNote,
  beginFeedbackRequest,
  completeFeedbackRequest,
  failFeedbackRequest,
  getFeedbackContext,
  getJournalEntryDurationLabel,
  getJournalEntryTimeLabel,
  insertTextDecoration,
  QUICK_NOTE_KAOMOJI,
  updateJournalEntryText,
} from '../src/utils/journalWritingModel.js';

const journalWithCloud = () => ({
  dateKey: '2026-09-01',
  cloudBalance: 1,
  feedbackReviewedEntryIds: [],
  entries: [
    {
      id: 'cloud-1',
      kind: 'cloudReflection',
      rawText: '把开场逻辑重新理顺了。',
      startTime: '09:00',
      endTime: '09:30',
      durationMinutes: 30,
    },
  ],
});

test('a quick note is appended as an ordinary handwritten record without adding cloud time', () => {
  const result = addQuickNote(journalWithCloud(), '忽然想到：目录只保留日期和一个词。', Date.parse('2026-09-01T10:08:00+08:00'));

  assert.equal(result.ok, true);
  assert.equal(result.entry.kind, 'quickNote');
  assert.equal(result.entry.startTime, '10:08');
  assert.equal(result.entry.rawText, '忽然想到：目录只保留日期和一个词。');
  assert.equal(result.entry.durationMinutes, 0);
  assert.equal(result.journal.entries.length, 2);
  assert.equal(result.journal.cloudBalance, 1);
});

test('blank quick notes are rejected without changing the journal', () => {
  const journal = journalWithCloud();
  const result = addQuickNote(journal, '   ', 1_000);

  assert.equal(result.ok, false);
  assert.equal(result.journal, journal);
});

test('only the user-provided kaomoji are offered, in the confirmed order', () => {
  assert.deepEqual(QUICK_NOTE_KAOMOJI, [
    '(｡•̀ᴗ-)✧',
    '(⸝⸝>ᴗ(>ᴗ<⸝⸝)',
    '🍭(ᵔᵕᵔ˶)',
    'ヽ(≧Д≦)ノ',
    'づ♡ど',
    '( ꒪⌓ ꒪)',
    '(৹ᵒ̴̶̷᷄́ฅᵒ̴̶̷᷅৹)sorry……',
    '^>△<^',
    '(ฅωฅ *)',
    '•͈ ₃ •͈',
    '(ᐥᐜᐥ)♡︎ᐝ',
    '(´இωஇ｀)',
    '(￣▽￣)ノ🍉',
    'ദ്ദി˶•̀֊•́)✧',
  ]);
});

test('a chosen kaomoji inserts like text at the cursor or directly after the writing', () => {
  const insertion = insertTextDecoration('今天很好', '(｡•̀ᴗ-)✧', 2, 2);
  assert.deepEqual(insertion, {
    text: '今天(｡•̀ᴗ-)✧很好',
    cursor: 10,
  });
  assert.deepEqual(insertTextDecoration('今天很好', '(￣▽￣)ノ🍉', 4, 4), {
    text: '今天很好(￣▽￣)ノ🍉',
    cursor: 12,
  });
});

test('legacy cloud reflections show their reflection time while ordinary ranges stay unchanged', () => {
  assert.equal(getJournalEntryTimeLabel({
    kind: 'cloudReflection',
    startTime: '18:13',
    endTime: '20:56',
  }), '20:56');
  assert.equal(getJournalEntryTimeLabel({
    kind: 'cloudReflection',
    startTime: '20:56',
    endTime: '',
  }), '20:56');
  assert.equal(getJournalEntryTimeLabel({
    kind: 'quickNote',
    startTime: '18:13',
    endTime: '20:56',
  }), '18:13—20:56');
});

test('thirty-minute cloud reflections use a quiet written duration instead of a badge label', () => {
  assert.equal(getJournalEntryDurationLabel({ durationMinutes: 30 }), '三十分钟');
  assert.equal(getJournalEntryDurationLabel({ durationMinutes: 0 }), '');
});

test('eraser correction changes only the selected writing and cannot erase it into an empty record', () => {
  const journal = journalWithCloud();
  const corrected = updateJournalEntryText(journal, 'cloud-1', '把开场的四格说明重新画顺了。');

  assert.equal(corrected.ok, true);
  assert.equal(corrected.journal.entries[0].rawText, '把开场的四格说明重新画顺了。');
  assert.equal(corrected.journal.entries[0].durationMinutes, 30);
  assert.equal(corrected.journal.cloudBalance, 1);
  assert.equal(updateJournalEntryText(journal, 'cloud-1', '   ').ok, false);
  assert.equal(updateJournalEntryText(journal, 'missing', '修改').ok, false);
});

test('feedback context does not repeat a legacy cloud reflection as a false focus-time range', () => {
  const context = getFeedbackContext({
    entries: [{
      id: 'cloud-legacy',
      kind: 'cloudReflection',
      rawText: '回来复盘并播撒这一朵云。',
      startTime: '18:13',
      endTime: '20:56',
    }],
  });

  assert.equal(context.text, '20:56 回来复盘并播撒这一朵云。');
});

test('feedback reads all new records since the previous successful annotation', () => {
  const journal = {
    ...journalWithCloud(),
    feedbackReviewedEntryIds: ['cloud-1'],
    entries: [
      ...journalWithCloud().entries,
      { id: 'note-2', kind: 'quickNote', rawText: '补完目录的间距。', startTime: '10:08' },
      { id: 'note-3', kind: 'quickNote', rawText: '还是觉得页码要再小一点。', startTime: '10:21' },
    ],
  };

  const context = getFeedbackContext(journal);
  assert.deepEqual(context.entryIds, ['note-2', 'note-3']);
  assert.match(context.text, /10:08.*补完目录的间距/);
  assert.match(context.text, /10:21.*页码要再小一点/);
  assert.doesNotMatch(context.text, /开场逻辑/);
});

test('one cloud is kept until Ruanruan successfully finishes the touch response', () => {
  const journal = journalWithCloud();
  const pending = beginFeedbackRequest(journal, 'feedback-1');

  assert.equal(pending.ok, true);
  assert.equal(pending.journal.cloudBalance, 1);
  assert.equal(pending.journal.feedbackRequest.status, 'pending');
  assert.deepEqual(pending.journal.feedbackRequest.entryIds, ['cloud-1']);

  const completed = completeFeedbackRequest(pending.journal, 'feedback-1', '这段总算理顺了。哼，本云也就看了两遍。');
  assert.equal(completed.ok, true);
  assert.equal(completed.journal.cloudBalance, 0);
  assert.deepEqual(completed.journal.feedbackReviewedEntryIds, ['cloud-1']);
  assert.equal(completed.journal.feedbackRequest, null);
  assert.equal(completed.journal.entries[0].liveReply, '这段总算理顺了。哼，本云也就看了两遍。');

  const duplicate = completeFeedbackRequest(completed.journal, 'feedback-1', '重复回应');
  assert.equal(duplicate.ok, false);
  assert.equal(duplicate.journal.cloudBalance, 0);
});

test('a failed touch request keeps the cloud and can be retried', () => {
  const pending = beginFeedbackRequest(journalWithCloud(), 'feedback-2');
  const failed = failFeedbackRequest(pending.journal, 'feedback-2');

  assert.equal(failed.cloudBalance, 1);
  assert.equal(failed.feedbackRequest, null);
  assert.equal(beginFeedbackRequest(failed, 'feedback-3').ok, true);
});

test('Ruanruan touch is locked without both a spendable cloud and new writing', () => {
  const noCloud = { ...journalWithCloud(), cloudBalance: 0 };
  assert.equal(beginFeedbackRequest(noCloud, 'feedback-4').error, '云端笔还没有点亮。');

  const noNewWriting = { ...journalWithCloud(), feedbackReviewedEntryIds: ['cloud-1'] };
  assert.equal(beginFeedbackRequest(noNewWriting, 'feedback-5').error, '先写下一点新内容，再请软软从云端回你一句。');
});
