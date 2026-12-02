function clockTime(timestamp) {
  const date = new Date(timestamp);
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function spendableCloudCount(journal) {
  const storedCount = Object.hasOwn(journal || {}, 'cloudBalance')
    ? journal.cloudBalance
    : journal?.feedbackCredits;
  return Math.max(0, Math.floor(Number(storedCount) || 0));
}

function reviewedIds(journal) {
  return Array.isArray(journal?.feedbackReviewedEntryIds)
    ? journal.feedbackReviewedEntryIds.filter(Boolean)
    : [];
}

export const QUICK_NOTE_KAOMOJI = Object.freeze([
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

export function insertTextDecoration(rawText, decoration, selectionStart, selectionEnd = selectionStart) {
  const text = String(rawText || '');
  const insert = String(decoration || '');
  const start = Math.max(0, Math.min(text.length, Number(selectionStart) || 0));
  const end = Math.max(start, Math.min(text.length, Number(selectionEnd) || start));
  return {
    text: `${text.slice(0, start)}${insert}${text.slice(end)}`,
    cursor: start + insert.length,
  };
}

export function addQuickNote(journal, rawText, now = Date.now()) {
  const text = String(rawText || '').trim();
  if (!text) return { ok: false, error: '先写下一点，再把它留在这页。', journal };

  const createdAtMs = Number.isFinite(Number(now)) ? Number(now) : Date.now();
  const entry = {
    id: `note-${createdAtMs}`,
    kind: 'quickNote',
    createdAt: new Date(createdAtMs).toISOString(),
    startTime: clockTime(createdAtMs),
    endTime: '',
    durationMinutes: 0,
    rawText: text,
  };

  return {
    ok: true,
    entry,
    journal: {
      ...journal,
      entries: [...(journal?.entries || []), entry],
    },
  };
}

export function getJournalEntryTimeLabel(entry) {
  if (entry?.kind === 'cloudReflection') {
    return entry.recordedTime || entry.endTime || entry.startTime || '—';
  }
  return entry?.endTime
    ? `${entry.startTime || '—'}—${entry.endTime}`
    : (entry?.startTime || '—');
}

export function getJournalEntryDurationLabel(entry) {
  const minutes = Math.max(0, Math.round(Number(entry?.durationMinutes) || 0));
  if (!minutes) return '';
  return minutes === 30 ? '三十分钟' : `${minutes}分钟`;
}

export function updateJournalEntryText(journal, entryId, rawText) {
  const text = String(rawText || '').trim();
  if (!text) return { ok: false, error: '橡皮只用来纠错，不会把这段生活擦掉。', journal };
  const entries = journal?.entries || [];
  if (!entries.some((entry) => entry.id === entryId)) {
    return { ok: false, error: '没找到要修改的这段文字。', journal };
  }
  return {
    ok: true,
    journal: {
      ...journal,
      entries: entries.map((entry) => (
        entry.id === entryId ? { ...entry, rawText: text } : entry
      )),
    },
  };
}

export function getFeedbackContext(journal) {
  const reviewed = new Set(reviewedIds(journal));
  const entries = (journal?.entries || []).filter((entry) => (
    entry?.id && String(entry.rawText || '').trim() && !reviewed.has(entry.id)
  ));
  return {
    entryIds: entries.map((entry) => entry.id),
    text: entries.map((entry) => {
      const time = getJournalEntryTimeLabel(entry);
      return `${time} ${String(entry.rawText).trim()}`;
    }).join('\n'),
  };
}

export function beginFeedbackRequest(journal, requestId = `feedback-${Date.now()}`) {
  if (journal?.feedbackRequest?.status === 'pending') {
    return { ok: false, error: '软软正在看这一页。', journal };
  }
  if (spendableCloudCount(journal) < 1) {
    return { ok: false, error: '云端笔还没有点亮。', journal };
  }
  const context = getFeedbackContext(journal);
  if (!context.entryIds.length) {
    return { ok: false, error: '先写下一点新内容，再请软软从云端回你一句。', journal };
  }

  return {
    ok: true,
    context,
    requestId,
    journal: {
      ...journal,
      feedbackRequest: {
        id: requestId,
        status: 'pending',
        entryIds: context.entryIds,
      },
    },
  };
}

export function completeFeedbackRequest(journal, requestId, liveReply) {
  const request = journal?.feedbackRequest;
  if (!request || request.status !== 'pending' || request.id !== requestId) {
    return { ok: false, journal };
  }
  const targetId = request.entryIds.at(-1);
  const reply = String(liveReply || '').trim();
  const reviewed = [...new Set([...reviewedIds(journal), ...request.entryIds])];
  const currentJournal = { ...journal };
  delete currentJournal.feedbackCredits;

  return {
    ok: true,
    journal: {
      ...currentJournal,
      cloudBalance: Math.max(0, spendableCloudCount(journal) - 1),
      feedbackReviewedEntryIds: reviewed,
      feedbackRequest: null,
      entries: (journal.entries || []).map((entry) => (
        entry.id === targetId ? { ...entry, liveReply: reply, replyStatus: 'done' } : entry
      )),
    },
  };
}

export function failFeedbackRequest(journal, requestId) {
  if (journal?.feedbackRequest?.id !== requestId) return journal;
  return { ...journal, feedbackRequest: null };
}
