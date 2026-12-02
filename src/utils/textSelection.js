const valid = value => typeof value === 'number' && Number.isFinite(value) && value >= 0;
export function readTextSelection(event, previous, text = '') {
  const length = String(text).length;
  const detail = event?.nativeEvent?.detail || event?.detail;
  const input = event?.target;
  let start, end;
  if (valid(detail?.cursor)) {
    start = end = detail.cursor;
  } else if (typeof input?.setSelectionRange === 'function' && valid(input.selectionStart)) {
    start = input.selectionStart;
    end = valid(input.selectionEnd) ? input.selectionEnd : start;
  } else {
    start = valid(previous?.start) ? previous.start : length;
    end = valid(previous?.end) ? previous.end : start;
  }
  start = Math.min(length, start);
  return { start, end: Math.max(start, Math.min(length, end)) };
}

export function restoreTextSelection(input, cursor) {
  if (!input) return;
  if (typeof input.setSelectionRange === 'function') {
    input.focus();
    input.setSelectionRange(cursor, cursor);
  } else {
    // kbone forwards these properties to native textarea selection attributes.
    input.selectionStart = cursor;
    input.selectionEnd = cursor;
    input.setAttribute('cursor', String(cursor));
    input.focus();
  }
}
