export const SHARING_VISIBILITY = Object.freeze({
  PRIVATE: 'private',
  FRIENDS: 'friends',
});

function friendshipId(firstUserId, secondUserId) {
  return [firstUserId, secondUserId].sort().join('::');
}

function areFriends(state, firstUserId, secondUserId) {
  if (!firstUserId || !secondUserId || firstUserId === secondUserId) return false;
  return (state?.friendships || []).some((friendship) => (
    friendship.id === friendshipId(firstUserId, secondUserId)
      && friendship.members.includes(firstUserId)
      && friendship.members.includes(secondUserId)
  ));
}

function publicPage(page) {
  if (!page) return null;
  const {
    pageNumber: _pageNumber,
    originalPageNumber: _originalPageNumber,
    ...safePage
  } = page;
  return {
    ...safePage,
    entries: (safePage.entries || []).map((entry) => ({ ...entry })),
  };
}

function pageReaction(state, pageId) {
  const reaction = state?.reactions?.[pageId] || {};
  return {
    likes: [...new Set((reaction.likes || []).filter(Boolean))],
    kaomoji: { ...(reaction.kaomoji || {}) },
  };
}

function dateLabel(dateKey) {
  const [, month, day] = String(dateKey || '').split('-').map(Number);
  return month && day ? `${month}月${day}日` : '';
}

function pagePreview(page) {
  return String(page?.directoryWord || page?.entries?.[0]?.rawText || '留了一页生活')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24);
}

function journalToSharingPage(journal, ownerId, visibility = SHARING_VISIBILITY.PRIVATE) {
  return {
    id: `${ownerId}-${journal.dateKey}`,
    ownerId,
    sourceKind: 'journal',
    dateKey: journal.dateKey,
    dateDisplay: journal.dateDisplay || dateLabel(journal.dateKey),
    directoryWord: journal.directoryWord || '',
    ...(journal.pageNumber ? { pageNumber: journal.pageNumber } : {}),
    visibility,
    entries: (journal.entries || []).map((entry) => ({ ...entry })),
  };
}

export function createLocalSharingState(journals = [], nickname = '') {
  return {
    version: 1,
    profiles: {
      local: { id: 'local', nickname: String(nickname || '').trim() || '我', avatarText: String(nickname || '').trim().slice(0, 1) || '我' },
    },
    friendships: [],
    pages: journals
      .filter((journal) => journal?.dateKey && journal.isDawnStarted)
      .map((journal) => journalToSharingPage(journal, 'local')),
    reactions: {},
    friendInvites: [],
    externalShares: [],
  };
}

export function syncOwnerJournalPages(state, ownerId, journals = []) {
  const existingById = new Map((state?.pages || []).map((page) => [page.id, page]));
  const refreshed = journals
    .filter((journal) => journal?.dateKey && journal.isDawnStarted)
    .map((journal) => {
      const id = `${ownerId}-${journal.dateKey}`;
      return journalToSharingPage(
        journal,
        ownerId,
        existingById.get(id)?.visibility || SHARING_VISIBILITY.PRIVATE,
      );
    });
  return {
    ...state,
    pages: [
      ...(state?.pages || []).filter((page) => page.ownerId !== ownerId || page.sourceKind !== 'journal'),
      ...refreshed,
    ],
  };
}

export function createSharingDemoState() {
  return {
    version: 1,
    profiles: {
      aya: { id: 'aya', nickname: '亚亚', avatarText: '亚' },
      lin: { id: 'lin', nickname: '小林', avatarText: '林' },
    },
    friendships: [
      { id: 'aya::lin', members: ['aya', 'lin'], createdAt: '2026-09-01T10:00:00.000Z' },
    ],
    pages: [
      {
        id: 'aya-0903',
        ownerId: 'aya',
        dateKey: '2026-09-03',
        dateDisplay: '9月3日 星期四',
        directoryWord: '开心',
        pageNumber: 1,
        visibility: SHARING_VISIBILITY.FRIENDS,
        entries: [
          {
            id: 'aya-note-0903',
            startTime: '21:16',
            rawText: '和朋友沿着江边走了很久，风很大，但一路都在笑。',
            liveReply: '臭宝，看来今天的风没把你吹散，倒把开心吹得满页都是。',
          },
        ],
      },
      {
        id: 'aya-0904',
        ownerId: 'aya',
        dateKey: '2026-09-04',
        dateDisplay: '9月4日 星期五',
        directoryWord: '',
        pageNumber: 2,
        visibility: SHARING_VISIBILITY.PRIVATE,
        entries: [
          {
            id: 'aya-note-0904',
            startTime: '23:08',
            rawText: '今天只想安静待一会儿，这一页先留给自己。',
            liveReply: '那就留着。本云坐远一点，不催你开口。',
          },
        ],
      },
      {
        id: 'aya-0905',
        ownerId: 'aya',
        dateKey: '2026-09-05',
        dateDisplay: '9月5日 星期六',
        directoryWord: '云散',
        pageNumber: 3,
        visibility: SHARING_VISIBILITY.FRIENDS,
        entries: [
          {
            id: 'aya-note-0905',
            startTime: '18:42',
            rawText: '把拖了好几天的小事做完了，回家时刚好看见天边变成橘色。',
            liveReply: '本云作证：不是天突然放晴，是臭宝终于把压在心口的那块云推开了。',
          },
        ],
      },
      {
        id: 'lin-0903',
        ownerId: 'lin',
        dateKey: '2026-09-03',
        dateDisplay: '9月3日 星期四',
        directoryWord: '碰杯',
        pageNumber: 7,
        visibility: SHARING_VISIBILITY.FRIENDS,
        entries: [
          {
            id: 'lin-note-0903',
            startTime: '22:03',
            rawText: '临时约到一顿晚饭，话没说完，店先打烊了。',
            liveReply: '没说完的那半句，刚好可以当作下一次见面的借口。',
          },
        ],
      },
      {
        id: 'lin-0906',
        ownerId: 'lin',
        dateKey: '2026-09-06',
        dateDisplay: '9月6日 星期日',
        directoryWord: '早起',
        pageNumber: 8,
        visibility: SHARING_VISIBILITY.FRIENDS,
        entries: [
          {
            id: 'lin-note-0906',
            startTime: '08:12',
            rawText: '难得早起，买到了刚出炉的面包，纸袋一路都是热的。',
            liveReply: '今天的小确幸有温度，拿稳啦，别让本云偷吃一口。',
          },
        ],
      },
    ],
    reactions: {},
    friendInvites: [
      { id: 'invite-aya-demo', fromUserId: 'aya', status: 'pending' },
    ],
    externalShares: [
      { id: 'letter-demo-0905', ownerId: 'aya', pageId: 'aya-0905', active: true },
    ],
  };
}

export function getVisiblePagesForFriend(state, viewerId, ownerId) {
  if (!areFriends(state, viewerId, ownerId)) return [];
  return (state?.pages || [])
    .filter((page) => page.ownerId === ownerId && page.visibility === SHARING_VISIBILITY.FRIENDS)
    .sort((first, second) => first.dateKey.localeCompare(second.dateKey))
    .map(publicPage);
}

export function getFriendBookPage(state, viewerId, ownerId, requestedPageId) {
  const pages = getVisiblePagesForFriend(state, viewerId, ownerId);
  if (!pages.length) return null;
  const requestedIndex = requestedPageId
    ? pages.findIndex((page) => page.id === requestedPageId)
    : pages.length - 1;
  const index = requestedIndex >= 0 ? requestedIndex : pages.length - 1;
  const page = pages[index];
  return {
    owner: state.profiles?.[ownerId] ? { ...state.profiles[ownerId] } : null,
    page,
    previousPageId: pages[index - 1]?.id || null,
    nextPageId: pages[index + 1]?.id || null,
    reaction: pageReaction(state, page.id),
  };
}

export function getInboxRows(state, viewerId) {
  const friendIds = (state?.friendships || [])
    .filter((friendship) => friendship.members.includes(viewerId))
    .map((friendship) => friendship.members.find((memberId) => memberId !== viewerId))
    .filter(Boolean);

  return friendIds
    .map((friendId) => {
      const pages = getVisiblePagesForFriend(state, viewerId, friendId);
      const latest = pages.at(-1);
      if (!latest) return null;
      return {
        friendId,
        profile: { ...state.profiles[friendId] },
        latestPageId: latest.id,
        latestDate: dateLabel(latest.dateKey),
        preview: pagePreview(latest),
      };
    })
    .filter(Boolean)
    .sort((first, second) => {
      const firstPage = state.pages.find((page) => page.id === first.latestPageId);
      const secondPage = state.pages.find((page) => page.id === second.latestPageId);
      return secondPage.dateKey.localeCompare(firstPage.dateKey);
    });
}

export function setPageVisibility(state, ownerId, pageId, visibility) {
  if (![SHARING_VISIBILITY.PRIVATE, SHARING_VISIBILITY.FRIENDS].includes(visibility)) return state;
  const target = (state?.pages || []).find((page) => page.id === pageId);
  if (!target || target.ownerId !== ownerId || target.visibility === visibility) return state;
  return {
    ...state,
    pages: state.pages.map((page) => page.id === pageId ? { ...page, visibility } : page),
  };
}

export function toggleLike(state, viewerId, pageId) {
  const page = state?.pages?.find((candidate) => candidate.id === pageId);
  if (!page || page.visibility !== SHARING_VISIBILITY.FRIENDS || !areFriends(state, viewerId, page.ownerId)) return state;
  const current = pageReaction(state, pageId);
  const likes = current.likes.includes(viewerId)
    ? current.likes.filter((userId) => userId !== viewerId)
    : [...current.likes, viewerId];
  return {
    ...state,
    reactions: { ...state.reactions, [pageId]: { ...current, likes } },
  };
}

export function toggleKaomojiReaction(state, viewerId, pageId, kaomoji) {
  const page = state?.pages?.find((candidate) => candidate.id === pageId);
  if (!page || page.visibility !== SHARING_VISIBILITY.FRIENDS || !kaomoji || !areFriends(state, viewerId, page.ownerId)) return state;
  const current = pageReaction(state, pageId);
  const selected = current.kaomoji[viewerId];
  const nextKaomoji = { ...current.kaomoji };
  if (selected === kaomoji) delete nextKaomoji[viewerId];
  else nextKaomoji[viewerId] = kaomoji;
  return {
    ...state,
    reactions: { ...state.reactions, [pageId]: { ...current, kaomoji: nextKaomoji } },
  };
}

export function removeFriend(state, firstUserId, secondUserId) {
  const targetId = friendshipId(firstUserId, secondUserId);
  return {
    ...state,
    friendships: (state?.friendships || []).filter((friendship) => friendship.id !== targetId),
  };
}

export function addFriend(state, firstUserId, secondUserId) {
  if (!state?.profiles?.[firstUserId] || !state?.profiles?.[secondUserId] || firstUserId === secondUserId) return state;
  const id = friendshipId(firstUserId, secondUserId);
  if ((state.friendships || []).some((friendship) => friendship.id === id)) return state;
  return {
    ...state,
    friendships: [
      ...(state.friendships || []),
      { id, members: [firstUserId, secondUserId].sort(), createdAt: new Date().toISOString() },
    ],
  };
}

export function createFriendInvite(state, fromUserId, inviteId = `invite-${Date.now()}`) {
  if (!state?.profiles?.[fromUserId] || !inviteId) return { ok: false, state };
  const invite = { id: inviteId, fromUserId, status: 'pending' };
  return {
    ok: true,
    invite,
    state: {
      ...state,
      friendInvites: [
        ...(state.friendInvites || []).filter((candidate) => candidate.id !== inviteId),
        invite,
      ],
    },
  };
}

export function getFriendInvite(state, inviteId) {
  const invite = (state?.friendInvites || []).find((candidate) => candidate.id === inviteId);
  return invite ? { ...invite } : null;
}

export function acceptFriendInvite(state, recipientUserId, inviteId) {
  const invite = getFriendInvite(state, inviteId);
  if (
    !invite
    || invite.status !== 'pending'
    || invite.fromUserId === recipientUserId
    || !state?.profiles?.[recipientUserId]
  ) return { ok: false, state };

  const befriended = addFriend(state, invite.fromUserId, recipientUserId);
  return {
    ok: true,
    state: {
      ...befriended,
      friendInvites: (state.friendInvites || []).map((candidate) => (
        candidate.id === inviteId
          ? { ...candidate, status: 'accepted', acceptedBy: recipientUserId }
          : candidate
      )),
    },
  };
}

export function createExternalShare(state, ownerId, pageId, shareId = `letter-${Date.now()}`) {
  const page = state?.pages?.find((candidate) => candidate.id === pageId);
  if (!page || page.ownerId !== ownerId || !shareId) return { ok: false, state };
  const share = { id: shareId, ownerId, pageId, active: true };
  return {
    ok: true,
    share,
    state: {
      ...state,
      externalShares: [
        ...(state.externalShares || []).filter((candidate) => candidate.id !== shareId),
        share,
      ],
    },
  };
}

export function revokeExternalShare(state, ownerId, shareId) {
  return {
    ...state,
    externalShares: (state?.externalShares || []).map((share) => (
      share.id === shareId && share.ownerId === ownerId ? { ...share, active: false } : share
    )),
  };
}

export function getExternalSharedPage(state, shareId) {
  const share = (state?.externalShares || []).find((candidate) => candidate.id === shareId && candidate.active);
  if (!share) return null;
  const page = state.pages.find((candidate) => candidate.id === share.pageId && candidate.ownerId === share.ownerId);
  return publicPage(page);
}
