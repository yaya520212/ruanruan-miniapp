export const STICKER_IDS = ['puffed', 'peek', 'happy', 'sleepy', 'shy', 'teary'];
export const stickerToken = id => `⟦软软:${id}⟧`;
export function splitStickerText(value) {
  return String(value || '').split(/(⟦软软:(?:puffed|peek|happy|sleepy|shy|teary)⟧)/g).filter(Boolean).map(text => {
    const id = /^⟦软软:([^⟧]+)⟧$/.exec(text)?.[1];
    return STICKER_IDS.includes(id) ? { id } : { text };
  });
}
export function textToDelta(text, stickers) {
  const ops = splitStickerText(text).map(part => part.id
    ? { insert: { image: stickers.find(s => s.id === part.id).src }, attributes: { width: '28px', height: '28px' } }
    : { insert: part.text });
  ops.push({ insert: '\n' });
  return { ops };
}
export function deltaToText(delta, stickers) {
  const text = (delta?.ops || []).map(op => {
    if (typeof op.insert === 'string') return op.insert;
    const sticker = stickers.find(s => s.src === op.insert?.image);
    return sticker ? stickerToken(sticker.id) : '';
  }).join('');
  return text.endsWith('\n') ? text.slice(0, -1) : text;
}
