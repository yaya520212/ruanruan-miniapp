import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { QUICK_NOTE_KAOMOJI, getJournalEntryDurationLabel, getJournalEntryTimeLabel } from '../utils/journalWritingModel.js';
import {
  getExternalSharedPage,
  getFriendBookPage,
  getFriendInvite,
  getInboxRows,
} from '../utils/sharingLetterModel.js';

const SHARING_TABS = Object.freeze([
  { id: 'inbox', label: '来信', mark: '✉' },
  { id: 'friends', label: '好友', mark: '☁' },
  { id: 'mine', label: '我的', mark: '✦' },
]);

function dateOnly(page) {
  return String(page?.dateDisplay || '').split(' ')[0] || page?.dateKey || '';
}

function weekdayOnly(page) {
  return String(page?.dateDisplay || '').split(' ').slice(1).join(' ');
}

function profileFor(state, userId) {
  return state?.profiles?.[userId] || { id: userId, nickname: '一位朋友', avatarText: '云' };
}

function friendIdsFor(state, userId) {
  return (state?.friendships || [])
    .filter((friendship) => friendship.members.includes(userId))
    .map((friendship) => friendship.members.find((memberId) => memberId !== userId))
    .filter(Boolean);
}

function CloudLetterAvatar({ profile }) {
  return (
    <span className="cloud-letter-avatar" aria-hidden="true">
      <i />
      <b>{profile.avatarText || profile.nickname?.slice(0, 1) || '云'}</b>
    </span>
  );
}

function buildSharingUrl(kind, id, demoMode, currentUserId) {
  const url = new URL(window.location.href);
  url.searchParams.delete('shareLetter');
  url.searchParams.delete('friendInvite');
  url.searchParams.set(kind, id);
  if (demoMode) {
    url.searchParams.set('sharingDemo', '1');
    url.searchParams.set('role', currentUserId === 'aya' ? 'lin' : 'aya');
  } else {
    url.searchParams.delete('role');
  }
  return url.toString();
}

async function shareWithSystem({ title, text, url }) {
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url });
      return { ok: true, method: 'system' };
    } catch (error) {
      if (error?.name === 'AbortError') return { ok: false, cancelled: true };
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return { ok: true, method: 'clipboard' };
  } catch {
    return { ok: false, url };
  }
}

function wrapCanvasText(context, text, x, y, maxWidth, lineHeight, maxLines) {
  const characters = [...String(text || '')];
  const lines = [];
  let current = '';
  characters.forEach((character) => {
    const candidate = current + character;
    if (context.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = character;
    } else current = candidate;
  });
  if (current) lines.push(current);
  lines.slice(0, maxLines).forEach((line, index) => context.fillText(line, x, y + index * lineHeight));
}

function downloadSharePreview(page, profile) {
  const canvas = document.createElement('canvas');
  canvas.width = 1000;
  canvas.height = 800;
  const context = canvas.getContext('2d');
  if (!context) return;
  const gradient = context.createLinearGradient(0, 0, 1000, 800);
  gradient.addColorStop(0, '#effbfa');
  gradient.addColorStop(0.3, '#fffdf7');
  gradient.addColorStop(1, '#fff8d7');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 1000, 800);
  context.strokeStyle = 'rgba(113, 161, 168, .18)';
  for (let y = 150; y < 760; y += 54) {
    context.beginPath(); context.moveTo(80, y); context.lineTo(920, y); context.stroke();
  }
  context.fillStyle = '#456a72';
  context.font = '700 42px sans-serif';
  context.fillText(dateOnly(page), 88, 106);
  context.font = '26px sans-serif';
  wrapCanvasText(context, page.entries?.[0]?.rawText, 88, 190, 824, 54, 6);
  context.save();
  context.filter = 'blur(12px)';
  context.globalAlpha = 0.7;
  context.font = '23px sans-serif';
  wrapCanvasText(context, page.entries?.[0]?.liveReply || '这一页的后半段，打开小程序继续读。', 88, 522, 824, 50, 3);
  context.restore();
  context.fillStyle = 'rgba(255, 253, 247, .72)';
  context.fillRect(0, 610, 1000, 190);
  context.fillStyle = '#3f626a';
  context.font = '700 28px sans-serif';
  context.fillText('云边手账本', 88, 704);
  context.fillStyle = '#81979b';
  context.font = '20px sans-serif';
  context.fillText(`${profile.nickname} 分享了一页 · 打开小程序读完整内容`, 88, 746);
  const anchor = document.createElement('a');
  anchor.download = `云边手账本-${dateOnly(page)}.png`;
  anchor.href = canvas.toDataURL('image/png');
  anchor.click();
}

function SharedPageTeaser({ page, profile }) {
  return (
    <article className="shared-page-teaser">
      <header><strong>{dateOnly(page)}</strong><span>{weekdayOnly(page)}</span></header>
      <div className="shared-page-teaser-body">
        {(page.entries || []).map((entry) => (
          <section key={entry.id}>
            <small>{getJournalEntryTimeLabel(entry)}</small>
            <p>{entry.rawText}</p>
            {entry.liveReply && <aside>{entry.liveReply}</aside>}
          </section>
        ))}
      </div>
      <div className="shared-page-blur"><span>打开小程序，读完整页</span></div>
      <footer><b>云边手账本</b><span>{profile.nickname} 分享了一页</span></footer>
    </article>
  );
}

function FriendBook({ state, viewerId, ownerId, requestedPageId, onRequestedPage, onBack, onLike, onKaomoji }) {
  const [reactionOpen, setReactionOpen] = useState(false);
  const [flipDirection, setFlipDirection] = useState('');
  const view = getFriendBookPage(state, viewerId, ownerId, requestedPageId);

  useEffect(() => {
    if (view?.page?.id && view.page.id !== requestedPageId) onRequestedPage(view.page.id);
  }, [view?.page?.id, requestedPageId, onRequestedPage]);

  const flipTo = (pageId, direction) => {
    if (!pageId) return;
    setReactionOpen(false);
    setFlipDirection(direction);
    onRequestedPage(pageId);
    window.setTimeout(() => setFlipDirection(''), 520);
  };

  if (!view) {
    return (
      <section className="friend-book-empty">
        <span aria-hidden="true">☁</span>
        <h3>这本书暂时合上了</h3>
        <p>可能是好友关系或页面可见性刚刚发生了变化。</p>
        <button type="button" onClick={onBack}>回到来信</button>
      </section>
    );
  }

  const viewerReaction = view.reaction.kaomoji[viewerId] || '';
  const otherKaomoji = Object.entries(view.reaction.kaomoji)
    .filter(([userId]) => userId !== viewerId)
    .map(([userId, mark]) => ({ userId, mark, profile: profileFor(state, userId) }));

  return (
    <section className="friend-book-view" aria-label={`${view.owner.nickname}的云边手账本`}>
      <div className="friend-book-owner-ribbon">
        <CloudLetterAvatar profile={view.owner} />
        <span>正在翻 {view.owner.nickname} 的书</span>
      </div>
      <div className="friend-book-shell">
        <article className={`friend-book-page ${flipDirection ? `is-flipping-${flipDirection}` : ''}`}>
          <span className="friend-book-sky-doodle" aria-hidden="true">⌁　☁　⋆</span>
          <header className="friend-book-date">
            <strong>{dateOnly(view.page)}</strong>
            <span>{weekdayOnly(view.page)}</span>
          </header>
          <section className="friend-book-writing">
            {(view.page.entries || []).map((entry) => {
              const duration = getJournalEntryDurationLabel(entry);
              return (
                <article key={entry.id} className="friend-shared-entry">
                  <header>
                    <time>{getJournalEntryTimeLabel(entry)}</time>
                    {duration && <span>· {duration}</span>}
                  </header>
                  <p>{entry.rawText}</p>
                  {entry.liveReply && <aside>{entry.liveReply}</aside>}
                </article>
              );
            })}
          </section>

          <footer className="friend-page-reactions">
            <div className="friend-reaction-actions">
              <button
                type="button"
                className={view.reaction.likes.includes(viewerId) ? 'is-liked' : ''}
                onClick={() => onLike(view.page.id)}
                aria-label={view.reaction.likes.includes(viewerId) ? '取消喜欢这张分享页' : '喜欢这张分享页'}
              >
                {view.reaction.likes.includes(viewerId) ? '♥ 已喜欢' : '♡ 喜欢'}
              </button>
              <button type="button" onClick={() => setReactionOpen((open) => !open)} aria-expanded={reactionOpen}>
                {viewerReaction || ': 选一个颜文字'}
              </button>
            </div>
            {reactionOpen && (
              <div className="friend-kaomoji-tray" aria-label="选择一个颜文字回应">
                {QUICK_NOTE_KAOMOJI.map((mark) => (
                  <button
                    type="button"
                    key={mark}
                    className={viewerReaction === mark ? 'is-selected' : ''}
                    onClick={() => { onKaomoji(view.page.id, mark); setReactionOpen(false); }}
                  >{mark}</button>
                ))}
              </div>
            )}
            {(view.reaction.likes.length > 0 || otherKaomoji.length > 0) && (
              <div className="friend-reaction-summary">
                {view.reaction.likes.length > 0 && <p>♥ {view.reaction.likes.map((id) => profileFor(state, id).nickname).join('、')}</p>}
                {otherKaomoji.map(({ userId, mark, profile }) => <p key={userId}><b>{profile.nickname}：</b>{mark}</p>)}
              </div>
            )}
          </footer>

          {view.previousPageId && (
            <button
              type="button"
              className="friend-page-edge is-previous"
              onClick={() => flipTo(view.previousPageId, 'previous')}
              aria-label="翻看上一张分享页"
            >‹</button>
          )}
          {view.nextPageId && (
            <button
              type="button"
              className="friend-page-edge is-next"
              onClick={() => flipTo(view.nextPageId, 'next')}
              aria-label="翻看下一张分享页"
            >›</button>
          )}
        </article>
      </div>
      <button type="button" className="friend-book-back" onClick={onBack}>‹ 回到来信</button>
    </section>
  );
}

function ExternalSharePreview({ page, profile, activeShare, demoMode, currentUserId, onCreate, onRevoke, onClose }) {
  const [delivery, setDelivery] = useState(null);

  const sendPage = async () => {
    const shareId = activeShare?.id || onCreate(page.id);
    const url = buildSharingUrl('shareLetter', shareId, demoMode, currentUserId);
    const result = await shareWithSystem({
      title: `${profile.nickname}从云边递来一页`,
      text: `${dateOnly(page)}，后半页先藏起来了。`,
      url,
    });
    setDelivery({ ...result, url });
  };

  return (
    <div className="external-letter-scrim" onClick={onClose}>
      <section className="external-letter-preview" role="dialog" aria-modal="true" aria-label="分享这一页" onClick={(event) => event.stopPropagation()}>
        <button type="button" className="external-letter-close" onClick={onClose} aria-label="关闭分享预览">×</button>
        <header className="share-preview-heading">
          <small>分享这一页</small>
          <h3>朋友会先看到这里</h3>
          <p>前半页可读，后半页留一点悬念。</p>
        </header>
        <SharedPageTeaser page={page} profile={profile} />
        <div className="share-delivery-actions">
          <button type="button" className="is-primary" onClick={sendPage}>转发给微信好友</button>
          <button type="button" onClick={() => downloadSharePreview(page, profile)}>保存带水印预览图</button>
        </div>
        <p className="share-permission-note">转发：朋友点击卡片后读完整页。保存：得到一张带小程序名的预览图，图片本身不能点击。</p>
        {delivery?.method === 'clipboard' && <p className="share-delivery-result">分享链接已复制，也可以 <a href={delivery.url}>打开这张分享页</a></p>}
        {delivery?.ok === false && !delivery.cancelled && <p className="share-delivery-result">暂时没能唤起分享，请 <a href={delivery.url}>打开链接后再转发</a></p>}
        {(activeShare || delivery?.ok) && (
          <button type="button" className="revoke-share-button" onClick={() => { onRevoke(activeShare?.id || new URL(delivery.url).searchParams.get('shareLetter')); setDelivery(null); }}>停止这次分享</button>
        )}
      </section>
    </div>
  );
}

function FriendInviteSheet({ profile, demoMode, currentUserId, onCreate, onClose }) {
  const [delivery, setDelivery] = useState(null);
  const sendInvite = async () => {
    const inviteId = onCreate();
    const url = buildSharingUrl('friendInvite', inviteId, demoMode, currentUserId);
    const result = await shareWithSystem({
      title: `${profile.nickname}想和你交换手账页`,
      text: '接受后，你们才能互相翻阅主动设为好友可见的页面。',
      url,
    });
    setDelivery({ ...result, url });
  };
  return (
    <div className="external-letter-scrim" onClick={onClose}>
      <section className="friend-invite-sheet" role="dialog" aria-modal="true" aria-label="邀请好友" onClick={(event) => event.stopPropagation()}>
        <button type="button" className="external-letter-close" onClick={onClose} aria-label="关闭好友邀请">×</button>
        <span className="invite-sheet-mark" aria-hidden="true">✉</span>
        <small>邀请好友</small>
        <h3>先递出邀请，再交换生活</h3>
        <p>对方打开并接受后，你们才会成为好友。</p>
        <ol className="invite-flow-steps">
          <li><b>1</b><span>把邀请转发给一位朋友</span></li>
          <li><b>2</b><span>对方确认接受</span></li>
          <li><b>3</b><span>互看各自主动作好友可见的页</span></li>
        </ol>
        <button type="button" className="send-letter-button" onClick={sendInvite}>转发邀请给微信好友</button>
        {delivery?.method === 'clipboard' && <p className="share-delivery-result">邀请链接已复制，也可以 <a href={delivery.url}>打开这条邀请</a></p>}
        {delivery?.ok === false && !delivery.cancelled && <p className="share-delivery-result">暂时没能唤起分享，请 <a href={delivery.url}>打开邀请链接</a></p>}
      </section>
    </div>
  );
}

function IncomingSharedPage({ page, profile, onClose }) {
  return (
    <section className="incoming-shared-page">
      <header><small>一页来自云边的信</small><h3>{profile.nickname} 分享了 {dateOnly(page)}</h3></header>
      <article>
        <div className="incoming-page-date"><strong>{dateOnly(page)}</strong><span>{weekdayOnly(page)}</span></div>
        {(page.entries || []).map((entry) => <section key={entry.id}><small>{getJournalEntryTimeLabel(entry)}</small><p>{entry.rawText}</p>{entry.liveReply && <aside>{entry.liveReply}</aside>}</section>)}
      </article>
      <button type="button" onClick={onClose}>收下这一页，去看看我的手账</button>
    </section>
  );
}

function IncomingFriendInvite({ invite, sender, onAccept, onClose }) {
  const accepted = invite?.status === 'accepted';
  return (
    <section className="incoming-invite-page">
      <span aria-hidden="true">✉</span><small>一封好友邀请</small>
      <CloudLetterAvatar profile={sender} />
      <h3>{sender.nickname} 想和你交换手账页</h3>
      <p>成为好友后，也只能看到彼此主动设为“好友可见”的页面。</p>
      {accepted ? <button type="button" onClick={onClose}>已经是好友，去看新分享</button> : <button type="button" onClick={onAccept}>接受邀请</button>}
      <button type="button" className="incoming-invite-later" onClick={onClose}>暂时不接受</button>
    </section>
  );
}

export default function SharingLetterPanel({
  open,
  state,
  currentUserId,
  demoMode,
  incomingShareId,
  incomingInviteId,
  onClose,
  onSetVisibility,
  onToggleLike,
  onToggleKaomoji,
  onRemoveFriend,
  onCreateFriendInvite,
  onAcceptFriendInvite,
  onClearIncomingLink,
  onUpdateNickname,
  onCreateExternalShare,
  onRevokeExternalShare,
}) {
  const [tab, setTab] = useState('inbox');
  const [selectedFriendId, setSelectedFriendId] = useState(null);
  const [selectedPageId, setSelectedPageId] = useState(null);
  const [sharePreviewPageId, setSharePreviewPageId] = useState(null);
  const [inviteSheetOpen, setInviteSheetOpen] = useState(false);
  const [nicknameDraft, setNicknameDraft] = useState('');
  const [nicknameError, setNicknameError] = useState('');
  const [nicknameNotice, setNicknameNotice] = useState('');
  const profile = profileFor(state, currentUserId);
  const inboxRows = useMemo(() => getInboxRows(state, currentUserId), [state, currentUserId]);
  const friendIds = useMemo(() => friendIdsFor(state, currentUserId), [state, currentUserId]);
  const ownPages = useMemo(() => (state?.pages || [])
    .filter((page) => page.ownerId === currentUserId)
    .sort((first, second) => second.dateKey.localeCompare(first.dateKey)), [state, currentUserId]);
  const otherDemoUserId = currentUserId === 'aya' ? 'lin' : 'aya';
  const incomingPage = incomingShareId ? getExternalSharedPage(state, incomingShareId) : null;
  const incomingInvite = incomingInviteId ? getFriendInvite(state, incomingInviteId) : null;

  useEffect(() => {
    setSelectedFriendId(null);
    setSelectedPageId(null);
    setSharePreviewPageId(null);
    setInviteSheetOpen(false);
    setNicknameError('');
    setNicknameNotice('');
  }, [currentUserId, open]);

  useEffect(() => {
    setNicknameDraft(profile.nickname);
  }, [currentUserId, open, profile.nickname]);

  if (!open) return null;

  const selectFriendBook = (friendId, pageId = null) => {
    setSelectedFriendId(friendId);
    setSelectedPageId(pageId);
  };

  const switchTab = (nextTab) => {
    setTab(nextTab);
    setSelectedFriendId(null);
    setSelectedPageId(null);
  };

  const saveNickname = () => {
    const nickname = nicknameDraft.trim();
    if (!nickname) {
      setNicknameError('名字先写一个字，再把它收进信封。');
      return;
    }
    onUpdateNickname(nickname);
    setNicknameError('');
    setNicknameNotice('已保存，好友会看到这个名字。');
  };

  const toggleKaomoji = (pageId, mark) => onToggleKaomoji(pageId, mark);
  const previewPage = ownPages.find((page) => page.id === sharePreviewPageId);
  const activeShare = previewPage
    ? (state.externalShares || []).find((share) => share.ownerId === currentUserId && share.pageId === previewPage.id && share.active)
    : null;
  const nicknameUnchanged = nicknameDraft.trim() === profile.nickname;

  const closeIncoming = (kind) => {
    onClearIncomingLink(kind);
    if (kind === 'friendInvite') setTab('friends');
  };

  return createPortal((
    <div className="sharing-letter-scrim" onClick={onClose}>
      <section className="sharing-letter-panel" role="dialog" aria-modal="true" aria-label="分享信" onClick={(event) => event.stopPropagation()}>
        <header className="sharing-letter-header">
          <div>
            <small>LETTERS SHARED BY THE CLOUD</small>
            <h2>分享信</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="收起分享信">×</button>
        </header>

        <div className="sharing-letter-content">
          {incomingShareId ? (
            incomingPage ? <IncomingSharedPage page={incomingPage} profile={profileFor(state, incomingPage.ownerId)} onClose={() => closeIncoming('shareLetter')} /> : <section className="sharing-link-unavailable"><span>✉</span><h3>这封分享信已经合上了</h3><p>可能是分享者停止了这次分享。</p><button type="button" onClick={() => closeIncoming('shareLetter')}>回到分享信</button></section>
          ) : incomingInviteId ? (
            incomingInvite ? <IncomingFriendInvite invite={incomingInvite} sender={profileFor(state, incomingInvite.fromUserId)} onAccept={() => onAcceptFriendInvite(incomingInvite.id)} onClose={() => closeIncoming('friendInvite')} /> : <section className="sharing-link-unavailable"><span>✉</span><h3>这封邀请找不到了</h3><button type="button" onClick={() => closeIncoming('friendInvite')}>回到分享信</button></section>
          ) : selectedFriendId ? (
            <FriendBook
              state={state}
              viewerId={currentUserId}
              ownerId={selectedFriendId}
              requestedPageId={selectedPageId}
              onRequestedPage={setSelectedPageId}
              onBack={() => { setSelectedFriendId(null); setSelectedPageId(null); }}
              onLike={onToggleLike}
              onKaomoji={toggleKaomoji}
            />
          ) : tab === 'inbox' ? (
            <section className="sharing-tab-page sharing-inbox-page">
              <div className="letter-tab-intro">
                <span aria-hidden="true">✉</span>
                <div><h3>最近收到的分享</h3><p>每位朋友一行，点开就是 TA 的书。</p></div>
              </div>
              {inboxRows.length > 0 ? (
                <div className="sharing-inbox-list">
                  {inboxRows.map((row) => (
                    <button
                      type="button"
                      className="sharing-inbox-row"
                      key={row.friendId}
                      onClick={() => selectFriendBook(row.friendId, row.latestPageId)}
                    >
                      <CloudLetterAvatar profile={row.profile} />
                      <span className="sharing-inbox-copy">
                        <strong>{row.profile.nickname}</strong>
                        <em>{row.preview}</em>
                      </span>
                      <time>{row.latestDate}</time>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="sharing-empty-state"><span>☁</span><p>还没有收到新的分享。<br />去看看哪位朋友愿意和你交换一页生活。</p></div>
              )}
            </section>
          ) : tab === 'friends' ? (
            <section className="sharing-tab-page sharing-friends-page">
              <div className="sharing-tab-hero"><small>好友不是自动添加</small><h3>交换手账页，从一次邀请开始</h3><p>对方接受后，才会出现在好友列表里。</p></div>
              <button type="button" className="invite-friend-button" onClick={() => setInviteSheetOpen(true)}>
                <span>＋</span><div><strong>邀请一位朋友</strong><small>发邀请 → 对方接受 → 互看开放页</small></div><b>去邀请 ›</b>
              </button>
              {friendIds.length > 0 ? (
                <div className="sharing-friend-list">
                  {friendIds.map((friendId) => {
                    const friend = profileFor(state, friendId);
                    return (
                      <article key={friendId}>
                        <button type="button" onClick={() => selectFriendBook(friendId)}>
                          <CloudLetterAvatar profile={friend} /><span><strong>{friend.nickname}</strong><small>翻开 TA 的云边手账</small></span>
                        </button>
                        <button type="button" onClick={() => onRemoveFriend(friendId)}>移除</button>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="sharing-empty-state is-friends"><span>☁</span><p>信封里还没有朋友。<br />邀请后，对方接受才会出现在这里。</p></div>
              )}
            </section>
          ) : (
            <section className="sharing-tab-page sharing-mine-page">
              <div className="sharing-profile-editor">
                <CloudLetterAvatar profile={profile} />
                <label><span>好友看到的名字</span><input value={nicknameDraft} maxLength={12} onChange={(event) => { setNicknameDraft(event.target.value); setNicknameError(''); setNicknameNotice(''); }} /></label>
                <button type="button" onClick={saveNickname} disabled={nicknameUnchanged}>保存昵称</button>
              </div>
              {nicknameError && <p className="sharing-nickname-error" role="alert">{nicknameError}</p>}
              {nicknameNotice && <p className="sharing-nickname-notice" role="status">{nicknameNotice}</p>}
              <header className="sharing-section-heading"><h3>我的页面</h3><small>每一页默认只属于自己</small></header>
              {ownPages.length > 0 ? (
                <div className="sharing-own-page-list">
                  {ownPages.map((page) => {
                    const reaction = state.reactions?.[page.id] || { likes: [], kaomoji: {} };
                    const likes = (reaction.likes || []).filter((userId) => userId !== currentUserId);
                    const marks = Object.entries(reaction.kaomoji || {}).filter(([userId]) => userId !== currentUserId);
                    return (
                      <article key={page.id}>
                        <div><time>{dateOnly(page)}</time><p>{page.directoryWord || page.entries?.[0]?.rawText || '这一页还很安静'}</p></div>
                        <div className="sharing-page-actions">
                          <button
                            type="button"
                            className={page.visibility === 'friends' ? 'is-visible' : ''}
                            onClick={() => onSetVisibility(page.id, page.visibility === 'friends' ? 'private' : 'friends')}
                          >{page.visibility === 'friends' ? '好友可见' : '仅自己可见'}</button>
                          <button type="button" className="share-page-button" onClick={() => setSharePreviewPageId(page.id)}>分享这一页</button>
                        </div>
                        {(likes.length > 0 || marks.length > 0) && (
                          <div className="sharing-own-reaction-summary">
                            {likes.length > 0 && <p>♥ {likes.map((userId) => profileFor(state, userId).nickname).join('、')}喜欢了这一页</p>}
                            {marks.map(([userId, mark]) => <p key={userId}><b>{profileFor(state, userId).nickname}：</b>{mark}</p>)}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="sharing-empty-state is-pages"><span>✎</span><p>先在云边手账里写下一页，<br />它才会来到这里等你决定。</p></div>
              )}
            </section>
          )}
        </div>

        {!selectedFriendId && !incomingShareId && !incomingInviteId && (
          <nav className="sharing-letter-tabs" aria-label="分享信分页">
            {SHARING_TABS.map((item) => (
              <button type="button" key={item.id} className={tab === item.id ? 'is-active' : ''} onClick={() => switchTab(item.id)}>
                <span aria-hidden="true">{item.mark}</span>{item.label}
              </button>
            ))}
          </nav>
        )}

        {previewPage && (
          <ExternalSharePreview
            page={previewPage}
            profile={profile}
            activeShare={activeShare}
            demoMode={demoMode}
            currentUserId={currentUserId}
            onCreate={onCreateExternalShare}
            onRevoke={onRevokeExternalShare}
            onClose={() => setSharePreviewPageId(null)}
          />
        )}
        {inviteSheetOpen && (
          <FriendInviteSheet
            profile={profile}
            demoMode={demoMode}
            currentUserId={currentUserId}
            otherDemoUserId={otherDemoUserId}
            onCreate={onCreateFriendInvite}
            onClose={() => setInviteSheetOpen(false)}
          />
        )}
      </section>
    </div>
  ), document.body);
}
