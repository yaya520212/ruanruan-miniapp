export const BOOK_STAGES = Object.freeze({
  COVER: 'cover',
  TITLE: 'title',
  PREFACE: 'preface',
  GUIDE: 'guide',
  DIRECTORY: 'directory',
  JOURNAL: 'journal',
});

export const DIRECTORY_EPIGRAPH = '人生若只如初见，此后朝夕皆可念';
export const DAILY_TODO_LIMIT = 5;

export function normalizeDailyTodos(todos = []) {
  return Array.from({ length: DAILY_TODO_LIMIT }, (_, index) => {
    const source = todos[index];
    const rawText = typeof source === 'string' ? source : source?.text;
    const text = String(rawText || '').trim().slice(0, 40);
    return {
      id: source?.id || `todo-${index + 1}`,
      text,
      completed: Boolean(text && source?.completed),
    };
  });
}

export function updateJournalTodo(journal, index, patch = {}) {
  if (!journal || !Number.isInteger(index) || index < 0 || index >= DAILY_TODO_LIMIT) return journal;
  const todos = normalizeDailyTodos(journal.todos);
  const current = todos[index];
  const text = Object.hasOwn(patch, 'text')
    ? String(patch.text || '').trim().slice(0, 40)
    : current.text;
  todos[index] = {
    ...current,
    text,
    completed: Boolean(text && (Object.hasOwn(patch, 'completed') ? patch.completed : current.completed)),
  };
  return { ...journal, todos };
}

export function formatJournalPageNumber(pageNumber) {
  return String(Math.max(1, Number(pageNumber) || 1)).padStart(2, '0');
}

export function getJournalDateHeading(dateKey) {
  const [year, month, day] = String(dateKey || '').split('-').map(Number);
  if (![year, month, day].every(Number.isFinite)) return { date: '', weekday: '' };
  const date = new Date(year, month - 1, day, 12);
  const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  return {
    date: `${month}月${day}日`,
    weekday: weekdays[date.getDay()],
  };
}

export function hasJournalContent(journal) {
  if (!journal || journal.deletedAt) return false;
  return Boolean(
    (journal.entries || []).some(entry => String(entry.rawText || '').trim())
    || (journal.todos || []).some(todo => String(typeof todo === 'string' ? todo : todo?.text || '').trim())
    || String(journal.eveningSummary || journal.directoryWord || '').trim()
    || Number(journal.totalSteamMinutes) > 0 || Number(journal.releasedCloudsCount) > 0
    || Number(journal.totalCloudsCount) > 0 || journal.warmCloudRound || journal.activeSession
  );
}

// This removes a page from the book. Recovery revisions remain on the server.
// Keep a value in the normal sync stream so an acknowledged deletion restores correctly.
export function deleteJournalPage(journal, deletedAt = new Date().toISOString()) {
  return { dateKey: journal.dateKey, dateDisplay: journal.dateDisplay,
    deletedAt, isDawnStarted: false, entries: [], todos: [] };
}

function openedJournals(journals = []) {
  return journals.filter((journal) => journal?.dateKey && hasJournalContent(journal));
}

export function activateJournalDay(journal, journals = [], openedAt = new Date().toISOString()) {
  if (journal?.isDawnStarted && Number(journal.pageNumber) >= 1) return journal;

  const opened = openedJournals(journals).filter((item) => item.dateKey !== journal.dateKey);
  const nextPageNumber = opened.length + 1;

  return {
    ...journal,
    isDawnStarted: true,
    openedAt,
    dawnTime: formatClockTime(openedAt),
    pageNumber: nextPageNumber,
    entries: Array.isArray(journal?.entries) ? journal.entries : [],
    todos: normalizeDailyTodos(journal?.todos),
    totalSteamMinutes: Number(journal?.totalSteamMinutes) || 0,
    totalCloudsCount: Number(journal?.releasedCloudsCount) || Number(journal?.totalCloudsCount) || 0,
    releasedCloudsCount: Number(journal?.releasedCloudsCount) || Number(journal?.totalCloudsCount) || 0,
    warmCloudRound: journal?.warmCloudRound || null,
    activeSession: null,
  };
}

export function ensureJournalDayForVisit(journals = [], journal, openedAt = new Date().toISOString()) {
  if (!journal?.dateKey) return { created: false, journal, journals };
  const existing = journals.find((item) => item.dateKey === journal.dateKey);
  const source = existing || journal;
  if (source.isDawnStarted && Number(source.pageNumber) >= 1) {
    return { created: false, journal: source, journals };
  }

  const activated = activateJournalDay(source, journals, openedAt);
  const found = journals.some((item) => item.dateKey === activated.dateKey);
  return {
    created: true,
    journal: activated,
    journals: found
      ? journals.map((item) => (item.dateKey === activated.dateKey ? activated : item))
      : [...journals, activated],
  };
}

export function updateJournalDirectoryWord(journal, value) {
  if (!journal) return journal;
  if (Number(journal.pageNumber) === 1) {
    const { directoryWord: _directoryWord, ...firstPage } = journal;
    return firstPage;
  }
  const directoryWord = Array.from(String(value || '').replace(/\s+/g, '')).slice(0, 4).join('');
  return { ...journal, directoryWord };
}

function withLegacyPageNumbers(journals) {
  const chronological = openedJournals(journals).sort((a, b) => {
    const first = a.openedAt || `${a.dateKey}T00:00:00`;
    const second = b.openedAt || `${b.dateKey}T00:00:00`;
    return first.localeCompare(second);
  });

  return chronological.map((journal, index) => ({
    ...journal,
    pageNumber: index + 1,
  }));
}

export function buildDirectoryEntries(journals = []) {
  return withLegacyPageNumbers(journals).map((journal, index) => ({
    ...journal,
    kind: 'journal',
    sequence: formatJournalPageNumber(journal.pageNumber),
    dateDisplay: String(journal.dateDisplay || journal.dateKey || '').split(' ')[0],
    title: index === 0 ? '初见' : journal.directoryWord || '',
    isFirstMeeting: index === 0,
  }));
}

export function finalizeJournalDay(journal, { signedAt = new Date().toISOString(), summary = '' } = {}) {
  return {
    ...journal,
    activeSession: null,
    isSunsetFinished: true,
    sunsetTime: formatClockTime(signedAt),
    signedAt,
    eveningSummary: summary,
    entries: (journal.entries || []).map(({ liveReply: _liveReply, ...entry }) => entry),
  };
}

export function shouldCompleteRibbonPull(startY, endY, threshold = 62) {
  return Number.isFinite(startY) && Number.isFinite(endY) && endY - startY >= threshold;
}

export function resolvePageGesture({
  startX,
  startY,
  endX,
  endY,
  width,
  interactive = false,
  swipeThreshold = 56,
  tapSlop = 12,
  edgeRatio = 0.24,
} = {}) {
  if (interactive || ![startX, startY, endX, endY, width].every(Number.isFinite) || width <= 0) return null;
  const deltaX = endX - startX;
  const deltaY = endY - startY;
  const horizontalDistance = Math.abs(deltaX);
  const verticalDistance = Math.abs(deltaY);

  if (horizontalDistance >= swipeThreshold && horizontalDistance > verticalDistance * 1.25) {
    return deltaX < 0 ? 'next' : 'previous';
  }

  if (horizontalDistance <= tapSlop && verticalDistance <= tapSlop) {
    if (startX >= width * (1 - edgeRatio)) return 'next';
    if (startX <= width * edgeRatio) return 'previous';
  }

  return null;
}

export function getAdjacentOpenedPage(journals = [], dateKey, direction) {
  const pages = withLegacyPageNumbers(journals).sort((a, b) => a.pageNumber - b.pageNumber);
  const index = pages.findIndex((journal) => journal.dateKey === dateKey);
  if (index < 0) return direction < 0 ? [...pages].reverse().find(page => page.dateKey < dateKey) || null : pages.find(page => page.dateKey > dateKey) || null;
  return pages[index + (direction < 0 ? -1 : 1)] || null;
}

export function isFutureJournalDate(dateKey, todayKey) {
  return Boolean(dateKey && todayKey && dateKey > todayKey);
}

export function getNextPageTurnSoundIndex(previousIndex = -1, soundCount = 0, randomValue = Math.random()) {
  if (soundCount <= 1) return 0;
  const candidate = Math.min(soundCount - 1, Math.floor(Math.max(0, randomValue) * soundCount));
  return candidate === previousIndex ? (candidate + 1) % soundCount : candidate;
}

export function getNextBookStage(stage) {
  if (stage === BOOK_STAGES.COVER) return BOOK_STAGES.TITLE;
  if (stage === BOOK_STAGES.TITLE) return BOOK_STAGES.PREFACE;
  if (stage === BOOK_STAGES.PREFACE) return BOOK_STAGES.DIRECTORY;
  if (stage === BOOK_STAGES.GUIDE) return BOOK_STAGES.DIRECTORY;
  if (stage === BOOK_STAGES.DIRECTORY) return BOOK_STAGES.JOURNAL;
  return BOOK_STAGES.JOURNAL;
}

function formatClockTime(value) {
  const date = new Date(value);
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}
