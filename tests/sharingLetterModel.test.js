import test from 'node:test';
import assert from 'node:assert/strict';

import * as sharingModel from '../src/utils/sharingLetterModel.js';

const {
  addFriend,
  createExternalShare,
  createLocalSharingState,
  createSharingDemoState,
  getExternalSharedPage,
  getFriendBookPage,
  getInboxRows,
  getVisiblePagesForFriend,
  removeFriend,
  revokeExternalShare,
  setPageVisibility,
  syncOwnerJournalPages,
  toggleKaomojiReaction,
  toggleLike,
} = sharingModel;

test('real local journal pages enter the sharing module as private by default', () => {
  const state = createLocalSharingState([
    {
      dateKey: '2026-09-04',
      dateDisplay: '9月4日 星期五',
      isDawnStarted: true,
      pageNumber: 3,
      entries: [{ id: 'note-1', rawText: '今天写下了一点。' }],
    },
  ], '亚亚');

  assert.equal(state.profiles.local.nickname, '亚亚');
  assert.equal(state.pages[0].visibility, 'private');
  assert.equal(state.pages[0].ownerId, 'local');
});

test('journal synchronization keeps an already chosen visibility while refreshing the content', () => {
  const initial = setPageVisibility(createLocalSharingState([
    { dateKey: '2026-09-04', isDawnStarted: true, entries: [{ id: 'note-1', rawText: '旧文字' }] },
  ]), 'local', 'local-2026-09-04', 'friends');
  const synced = syncOwnerJournalPages(initial, 'local', [
    { dateKey: '2026-09-04', isDawnStarted: true, entries: [{ id: 'note-1', rawText: '新文字' }] },
  ]);

  assert.equal(synced.pages[0].visibility, 'friends');
  assert.equal(synced.pages[0].entries[0].rawText, '新文字');
});

test('two independent demo users start as mutual friends with a deliberate private gap', () => {
  const state = createSharingDemoState();
  const visible = getVisiblePagesForFriend(state, 'lin', 'aya');

  assert.deepEqual(visible.map((page) => page.dateKey), ['2026-09-03', '2026-09-05']);
  assert.equal(visible.some((page) => page.dateKey === '2026-09-04'), false);
});

test('a friend book page exposes real date and saved reply but never page numbering metadata', () => {
  const state = createSharingDemoState();
  const view = getFriendBookPage(state, 'lin', 'aya', 'aya-0903');

  assert.equal(view.page.dateKey, '2026-09-03');
  assert.match(view.page.entries[0].liveReply, /臭宝/);
  assert.equal(Object.hasOwn(view.page, 'pageNumber'), false);
  assert.equal(Object.hasOwn(view, 'pageNumber'), false);
  assert.equal(Object.hasOwn(view, 'pageCount'), false);
});

test('friend navigation skips private pages and opens the latest visible page by default', () => {
  const state = createSharingDemoState();
  const latest = getFriendBookPage(state, 'lin', 'aya');

  assert.equal(latest.page.id, 'aya-0905');
  assert.equal(latest.previousPageId, 'aya-0903');
  assert.equal(latest.nextPageId, null);

  const earlier = getFriendBookPage(state, 'lin', 'aya', latest.previousPageId);
  assert.equal(earlier.page.id, 'aya-0903');
  assert.equal(earlier.previousPageId, null);
  assert.equal(earlier.nextPageId, 'aya-0905');
});

test('inbox has one rectangular row per friend ordered by latest visible page', () => {
  const rows = getInboxRows(createSharingDemoState(), 'lin');

  assert.equal(rows.length, 1);
  assert.equal(rows[0].friendId, 'aya');
  assert.equal(rows[0].latestPageId, 'aya-0905');
  assert.equal(rows[0].latestDate, '9月5日');
});

test('a page stays private until its owner explicitly makes it friend-visible', () => {
  const initial = createSharingDemoState();
  assert.equal(getVisiblePagesForFriend(initial, 'lin', 'aya').some((page) => page.id === 'aya-0904'), false);

  const shared = setPageVisibility(initial, 'aya', 'aya-0904', 'friends');
  assert.deepEqual(
    getVisiblePagesForFriend(shared, 'lin', 'aya').map((page) => page.id),
    ['aya-0903', 'aya-0904', 'aya-0905'],
  );

  const denied = setPageVisibility(shared, 'lin', 'aya-0904', 'private');
  assert.equal(denied, shared);
});

test('each user can toggle one like without creating duplicates', () => {
  const initial = createSharingDemoState();
  const liked = toggleLike(initial, 'lin', 'aya-0905');
  const unliked = toggleLike(liked, 'lin', 'aya-0905');

  assert.deepEqual(liked.reactions['aya-0905'].likes, ['lin']);
  assert.deepEqual(unliked.reactions['aya-0905'].likes, []);
});

test('a private page rejects friend reactions even when its internal id is known', () => {
  const initial = createSharingDemoState();
  const liked = toggleLike(initial, 'lin', 'aya-0904');
  const reacted = toggleKaomojiReaction(initial, 'lin', 'aya-0904', 'づ♡ど');

  assert.equal(liked, initial);
  assert.equal(reacted, initial);
});

test('each user has one kaomoji per page and a new choice replaces or cancels it', () => {
  const initial = createSharingDemoState();
  const first = toggleKaomojiReaction(initial, 'lin', 'aya-0905', '(｡•̀ᴗ-)✧');
  const replaced = toggleKaomojiReaction(first, 'lin', 'aya-0905', 'づ♡ど');
  const cancelled = toggleKaomojiReaction(replaced, 'lin', 'aya-0905', 'づ♡ど');

  assert.deepEqual(first.reactions['aya-0905'].kaomoji, { lin: '(｡•̀ᴗ-)✧' });
  assert.deepEqual(replaced.reactions['aya-0905'].kaomoji, { lin: 'づ♡ど' });
  assert.deepEqual(cancelled.reactions['aya-0905'].kaomoji, {});
});

test('removing a friend immediately revokes the shared-book view and re-adding restores it', () => {
  const initial = createSharingDemoState();
  const removed = removeFriend(initial, 'lin', 'aya');

  assert.deepEqual(getVisiblePagesForFriend(removed, 'lin', 'aya'), []);
  assert.equal(getFriendBookPage(removed, 'lin', 'aya'), null);

  const restored = addFriend(removed, 'lin', 'aya');
  assert.equal(getVisiblePagesForFriend(restored, 'lin', 'aya').length, 2);
});

test('an external share grants one exact page to a stranger until its owner revokes it', () => {
  const initial = createSharingDemoState();
  const created = createExternalShare(initial, 'aya', 'aya-0904', 'share-private-page');

  assert.equal(created.ok, true);
  assert.equal(getExternalSharedPage(created.state, 'share-private-page').id, 'aya-0904');
  assert.equal(getExternalSharedPage(created.state, 'share-private-page').entries.length, 1);

  const revoked = revokeExternalShare(created.state, 'aya', 'share-private-page');
  assert.equal(getExternalSharedPage(revoked, 'share-private-page'), null);
});

test('a friend invitation creates a pending link and only acceptance creates the friendship', () => {
  assert.equal(typeof sharingModel.createFriendInvite, 'function');
  assert.equal(typeof sharingModel.acceptFriendInvite, 'function');
  assert.equal(typeof sharingModel.getFriendInvite, 'function');

  const withoutFriend = removeFriend(createSharingDemoState(), 'aya', 'lin');
  const created = sharingModel.createFriendInvite(withoutFriend, 'aya', 'invite-aya');

  assert.equal(created.ok, true);
  assert.equal(getFriendBookPage(created.state, 'lin', 'aya'), null);
  assert.deepEqual(sharingModel.getFriendInvite(created.state, 'invite-aya'), {
    id: 'invite-aya',
    fromUserId: 'aya',
    status: 'pending',
  });

  const accepted = sharingModel.acceptFriendInvite(created.state, 'lin', 'invite-aya');
  assert.equal(accepted.ok, true);
  assert.equal(sharingModel.getFriendInvite(accepted.state, 'invite-aya').status, 'accepted');
  assert.equal(getVisiblePagesForFriend(accepted.state, 'lin', 'aya').length, 2);
});
