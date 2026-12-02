import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import './App.css';
import './desk-storage.css';
import InlineNoteInput, { InlineNoteText, INLINE_STICKERS } from './components/InlineNoteInput.jsx';
import SharingLetterPanel from './components/SharingLetterPanel.jsx';
import { RELEASE_SCOPE } from './releaseScope.js';
import guideUpper from './assets/generated/tool-guide-upper-v1.png';
import guideLower from './assets/generated/tool-guide-lower-v1.png';
import coverImage from './assets/yunbian-cover-v1.png';
import flyleafArtwork from './assets/generated/flyleaf-ownership-page-v1.png';
import prefaceComicImage from './assets/generated/preface-character-comic-v4.png';
import coverCloudCrownImage from './assets/generated/top-cloud-crown-v1.png';
import aiPencilImage from './assets/generated/cloud-ai-pencil-cutout-v1.png';
import cloudPencilCaseImage from './assets/generated/cloud-pencil-case-open-v1-packed.png';
import ruanruanEraserImage from './assets/generated/ruanruan-cloud-eraser-cutout-v1.png';
import warmCloudCupBaseImage from './assets/generated/warm-cloud-cup-base-v1.png';
import warmCloudReadyOverlayImage from './assets/generated/warm-cloud-ready-overlay-v1.png';
import soundShellImage from './assets/generated/cloud-sea-sound-shell-v1.png';
import sharingLetterEnvelopeImage from './assets/generated/sharing-letter-envelope-v1.png';
import { COLLECTED_SOUNDS } from './data/collectedSounds.js';
import {
  BOOK_STAGES,
  DIRECTORY_EPIGRAPH,
  activateJournalDay,
  buildDirectoryEntries,
  deleteJournalPage,
  formatJournalPageNumber,
  getAdjacentOpenedPage,
  getJournalDateHeading,
  normalizeDailyTodos,
  resolvePageGesture,
  updateJournalDirectoryWord,
  updateJournalTodo,
} from './utils/journalBookModel.js';
import {
  abandonWarmCloudRound,
  formatWarmCloudExactProgress,
  getWarmCloudRoundSnapshot,
  pauseWarmCloudRound,
  releaseWarmCloud,
  resumeWarmCloudRound,
  startWarmCloudRound,
} from './utils/warmCloudModel.js';
import {
  addQuickNote,
  beginFeedbackRequest,
  completeFeedbackRequest,
  failFeedbackRequest,
  getJournalEntryDurationLabel,
  getJournalEntryTimeLabel,
  QUICK_NOTE_KAOMOJI,
  updateJournalEntryText,
} from './utils/journalWritingModel.js';
import {
  RUANRUAN_FIRST_POKE_TIP,
  RUANRUAN_POKE_LINES,
  requestRuanruanReply,
  resolveRuanruanPokeLine,
} from './utils/aiEngine.js';
import {
  AUTHOR_NAME_STORAGE_KEY,
  RUANRUAN_NICKNAME_STORAGE_KEY,
  buildFirstNicknameReply,
  normalizeProfileName,
} from './utils/frontMatterProfile.js';
import { playEraserChime, playMorningChime, playPaperFlipSound, playPopSound } from './utils/soundEffects.js';
import {
  chooseCollectedSound,
  fadeSoundAudio,
  toggleCollectedSound,
} from './utils/soundShellPlayer.js';
import {
  acceptFriendInvite,
  createExternalShare,
  createFriendInvite,
  createLocalSharingState,
  createSharingDemoState,
  removeFriend,
  revokeExternalShare,
  setPageVisibility,
  syncOwnerJournalPages,
  toggleKaomojiReaction,
  toggleLike,
} from './utils/sharingLetterModel.js';

const DAILY_TODO_MATH_LABELS = ['sin²α + cos²α', '√4̅', '|−3|', '2²', '10 ÷ 2'];
const SHARING_STORAGE_KEY = 'ruanruan_sharing_letter_v1';
function readSharingLink() {
  const params = new URLSearchParams(window.location.search);
  const demoMode = params.get('sharingDemo') === '1';
  const role = params.get('role');
  return {
    demoMode,
    role: demoMode && ['aya', 'lin'].includes(role) ? role : (demoMode ? 'aya' : 'local'),
    shareLetter: params.get('shareLetter') || '',
    friendInvite: params.get('friendInvite') || '',
  };
}
const SHARING_DEMO_STORAGE_KEY = 'ruanruan_sharing_letter_demo_v3';

function getDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function getDateDisplay(date = new Date()) {
  const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  return `${date.getMonth() + 1}月${date.getDate()}日 ${weekdays[date.getDay()]}`;
}

function readLocalText(key) {
  try {
    return localStorage.getItem(key) || '';
  } catch {
    return '';
  }
}

function resetBookViewportScroll() {
  const viewport = document.querySelector('.book-viewport');
  if (viewport) viewport.scrollTop = 0;
}

function blankJournal(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return {
    dateKey,
    dateDisplay: getDateDisplay(date),
    isDawnStarted: false,
    isSunsetFinished: false,
    weatherId: 'cloudy',
    entries: [],
    todos: normalizeDailyTodos(),
    activeSession: null,
    warmCloudRound: null,
    releasedCloudsCount: 0,
    totalSteamMinutes: 0,
    totalCloudsCount: 0,
    cloudBalance: 0,
    feedbackReviewedEntryIds: [],
    feedbackRequest: null,
  };
}

function normalizeEntry(entry) {
  return {
    id: entry.id || `entry-${Date.now()}-${Math.random()}`,
    startedAt: entry.startedAt || null,
    endedAt: entry.endedAt || null,
    startTime: entry.startTime || entry.timeStr || '',
    endTime: entry.endTime || '',
    durationMinutes: Number(entry.durationMinutes || entry.immerseMin) || 0,
    rawText: entry.rawText || entry.rawVoice || '',
    ...(entry.kind ? { kind: entry.kind } : {}),
    ...(entry.createdAt ? { createdAt: entry.createdAt } : {}),
    ...(entry.recordedAt ? { recordedAt: entry.recordedAt } : {}),
    ...(entry.roundStartedAt ? { roundStartedAt: entry.roundStartedAt } : {}),
    ...(Number(entry.cloudNumber) > 0 ? { cloudNumber: Number(entry.cloudNumber) } : {}),
    ...(entry.replyStatus ? { replyStatus: entry.replyStatus } : {}),
    ...(entry.liveReply ? { liveReply: entry.liveReply } : {}),
  };
}

function normalizeJournal(journal) {
  const entries = Array.isArray(journal.entries) ? journal.entries.map(normalizeEntry) : [];
  const totalSteamMinutes = entries.reduce((sum, entry) => sum + entry.durationMinutes, 0)
    || Number(journal.totalSteamMinutes)
    || 0;
  const releasedCloudsCount = Math.max(
    0,
    Number(journal.releasedCloudsCount)
      || entries.filter((entry) => Number(entry.cloudNumber) > 0).length
      || Number(journal.totalCloudsCount)
      || 0,
  );
  const cloudBalance = Math.max(
    0,
    Math.floor(Number(
      Object.hasOwn(journal, 'cloudBalance') ? journal.cloudBalance : journal.feedbackCredits,
    ) || 0),
  );
  const currentJournal = { ...journal };
  delete currentJournal.feedbackCredits;
  return {
    ...blankJournal(journal.dateKey),
    ...currentJournal,
    entries,
    todos: normalizeDailyTodos(journal.todos),
    activeSession: journal.activeSession?.startedAt ? journal.activeSession : null,
    warmCloudRound: journal.warmCloudRound?.status ? journal.warmCloudRound : null,
    releasedCloudsCount,
    totalSteamMinutes,
    totalCloudsCount: releasedCloudsCount,
    cloudBalance,
    feedbackReviewedEntryIds: Array.isArray(journal.feedbackReviewedEntryIds) ? journal.feedbackReviewedEntryIds : [],
    feedbackRequest: journal.feedbackRequest?.status === 'pending' ? journal.feedbackRequest : null,
    eveningSummary: journal.eveningSummary || journal.eveningReport?.summary || null,
  };
}

function readJournals() {
  const journals = [];
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (!key?.startsWith('ruanruan_journal_')) continue;
    try {
      journals.push(normalizeJournal(JSON.parse(localStorage.getItem(key))));
    } catch (error) {
      console.warn("JOURNAL_READ_FAILED", key, String(error?.message || error));
      // A broken old demo page is ignored instead of blocking the whole book.
    }
  }

  const activated = journals
    .filter((journal) => journal.isDawnStarted)
    .sort((a, b) => (a.openedAt || a.dateKey).localeCompare(b.openedAt || b.dateKey));
  const pageByDate = new Map(activated.map((journal, index) => [journal.dateKey, index + 1]));
  return journals.map((journal) => ({
    ...journal,
    ...(pageByDate.has(journal.dateKey) ? { pageNumber: pageByDate.get(journal.dateKey) } : {}),
  }));
}

function readSharingState(journals, nickname, demoMode) {
  const storageKey = demoMode ? SHARING_DEMO_STORAGE_KEY : SHARING_STORAGE_KEY;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved?.profiles && Array.isArray(saved.pages)) return saved;
  } catch {
    // A broken prototype social cache falls back to a clean, private-first state.
  }
  return demoMode ? createSharingDemoState() : createLocalSharingState(journals, nickname);
}

function BookTurnLayer({ active, direction, snapshot, underlay }) {
  if (!active) return null;
  return (
    <>
      {underlay?.html && (
        <div className="turning-underlay" aria-hidden="true">
          <div
            className="turning-sheet-content"
            style={{ '--snapshot-scroll': `${underlay.scrollTop}px` }}
            dangerouslySetInnerHTML={{ __html: underlay.html }}
          />
        </div>
      )}
      {snapshot?.html && (
        <div className={`turning-sheet turn-${direction} ${snapshot.kind === 'cover' ? 'turning-cover' : ''}`} aria-hidden="true">
          <div className="turning-sheet-face turning-sheet-front">
            <div
              className="turning-sheet-content"
              style={{ '--snapshot-scroll': `${snapshot.scrollTop}px` }}
              dangerouslySetInnerHTML={{ __html: snapshot.html }}
            />
            <span className="turning-sheet-light" />
            <span className="turning-sheet-shadow" />
          </div>
          <div className="turning-sheet-face turning-sheet-back" />
        </div>
      )}
    </>
  );
}

function CloudCrown() {
  return <img className="cover-cloud-crown" src={coverCloudCrownImage} alt="" aria-hidden="true" />;
}

function PageEdgeButton({ side, onClick, label, disabled }) {
  return (
    <button
      type="button"
      disabled={disabled}
      className={`page-edge-cue cue-${side}`}
      onClick={onClick}
      aria-label={label}
    >
      {side === 'previous' ? '‹' : '›'}
    </button>
  );
}

function BookAccessories({
  onOpenPencil,
  pencilEnabled,
  onOpenTodos,
  todoIsToday,
  todoFilledCount,
  todoCompletedCount,
  eraserEnabled,
  eraserMode,
  onToggleEraser,
  cloudBalance,
  warmCloudSnapshot,
  onStartWarmCloud,
  onPauseWarmCloud,
  onResumeWarmCloud,
  onAbandonWarmCloud,
  onBeginWarmCloudReflection,
  releasing,
  onOpenSounds,
  soundPlaying,
  onOpenSharing,
}) {
  const [lineIndex, setLineIndex] = useState(RUANRUAN_POKE_LINES.length - 1);
  const [bubbleText, setBubbleText] = useState('');
  const [bubbleKind, setBubbleKind] = useState('humor');
  const [bubbleOpen, setBubbleOpen] = useState(false);
  const [pokeCycle, setPokeCycle] = useState('');
  const hideTimer = useRef(null);
  const eraserHoldTimer = useRef(null);
  const eraserHeld = useRef(false);
  const hasShownFirstPokeTip = useRef(false);

  useEffect(() => () => {
    window.clearTimeout(hideTimer.current);
    window.clearTimeout(eraserHoldTimer.current);
  }, []);

  useEffect(() => {
    if (!eraserMode && bubbleKind === 'eraser') setBubbleOpen(false);
  }, [eraserMode, bubbleKind]);

  const pokeEraser = () => {
    playEraserChime();
    setPokeCycle((current) => current === 'a' ? 'b' : 'a');
    if (!hasShownFirstPokeTip.current) {
      const response = resolveRuanruanPokeLine(false, lineIndex);
      hasShownFirstPokeTip.current = response.hasShownFirstTip;
      setBubbleText(RUANRUAN_FIRST_POKE_TIP);
    } else {
      setLineIndex((current) => {
        const response = resolveRuanruanPokeLine(true, current);
        setBubbleText(response.text);
        return response.lineIndex;
      });
    }
    setBubbleKind('humor');
    setBubbleOpen(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setBubbleOpen(false), 5200);
  };

  const explainWarmCloud = () => {
    setBubbleKind('cup');
    setBubbleOpen(true);
    window.clearTimeout(hideTimer.current);
  };

  const usePencil = () => {
    if (pencilEnabled) {
      onOpenPencil();
      return;
    }
    setBubbleText('这支云端笔只在今天的书页上有用哦，回到今天那页再来找它吧。');
    setBubbleKind('pencil');
    setBubbleOpen(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setBubbleOpen(false), 7200);
  };

  const closeBubble = () => {
    window.clearTimeout(hideTimer.current);
    setBubbleOpen(false);
  };

  const toggleEraser = () => {
    playEraserChime();
    setPokeCycle((current) => current === 'a' ? 'b' : 'a');
    setBubbleKind('eraser');
    setBubbleOpen(true);
    window.clearTimeout(hideTimer.current);
    if (!eraserEnabled) {
      setBubbleText('翻到有字的书页，再长按本云借橡皮吧。');
      hideTimer.current = window.setTimeout(() => setBubbleOpen(false), 5200);
      return;
    }
    const nextMode = !eraserMode;
    onToggleEraser(nextMode);
    setBubbleText(nextMode
      ? '好啦，哪里写错了？直接点一下那段字。'
      : '橡皮收好啦，这一页又干干净净的。');
  };

  const beginEraserHold = (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    eraserHeld.current = false;
    window.clearTimeout(eraserHoldTimer.current);
    eraserHoldTimer.current = window.setTimeout(() => {
      eraserHeld.current = true;
      toggleEraser();
    }, 560);
  };

  const finishEraserHold = () => {
    window.clearTimeout(eraserHoldTimer.current);
    if (eraserHeld.current) {
      eraserHeld.current = false;
      return;
    }
    pokeEraser();
  };

  const cancelEraserHold = () => {
    window.clearTimeout(eraserHoldTimer.current);
    eraserHeld.current = false;
  };

  const cupMessage = warmCloudSnapshot.status === 'running'
    ? `${formatWarmCloudExactProgress(warmCloudSnapshot)}先去做眼前的事吧。`
    : warmCloudSnapshot.status === 'paused'
      ? `${formatWarmCloudExactProgress(warmCloudSnapshot)}想继续就继续，不想做也可以安静放下。`
      : warmCloudSnapshot.status === 'ready'
        ? '杯口已经有一朵云啦。回到书里写完复盘，才算真正播撒。'
        : `今天已经播撒 ${warmCloudSnapshot.releasedClouds} 朵。要不要再攒一朵？本云陪你半小时。`;

  return (
    <div className="book-tools-layer" aria-label="手账配套工具">
      <div className="desk-storage-row">
        <div className="cloud-pencil-case">
          <div className="cloud-pencil-case-art" aria-hidden="true"><img src={cloudPencilCaseImage} alt="" /></div>
      <button
        type="button"
        className={`daily-todo-tool ${todoIsToday ? 'is-today' : 'is-jump'}`}
        onClick={onOpenTodos}
        aria-label={todoIsToday ? '打开今日小事' : '启封今天并翻到今天'}
      >
        <i className="square-todo-paper" aria-hidden="true"><b /><b /><b /></i>
        <span>{todoIsToday ? '今日小事' : '启封今天'}</span>
        <small>{todoIsToday ? `${todoCompletedCount}/${todoFilledCount || 5}` : '↘'}</small>
      </button>
      <button
        type="button"
        className={`ai-pencil-tool ${cloudBalance > 0 ? 'has-spendable-cloud' : ''}`}
        onClick={usePencil}
        aria-label={pencilEnabled ? '打开随手记录' : '只有今天的书页可以记录'}
      >
        <img src={aiPencilImage} alt="刻着 AI 的浅蓝铅笔" />
        {cloudBalance > 0 && <span className="pencil-cloud-balance" aria-label={`${cloudBalance} 次云端回应`}>✦ {cloudBalance}</span>}
      </button>
      <button
        type="button"
        className={`sound-shell-tool ${soundPlaying ? 'is-playing' : ''}`}
        onClick={onOpenSounds}
        aria-label={soundPlaying ? '打开海螺声音页，当前正在播放' : '打开海螺里藏着的声音'}
      >
        <img src={soundShellImage} alt="收藏了许多声音的云海海螺" />
        <span className="sound-shell-waves" aria-hidden="true"><i /><i /><i /></span>
      </button>
      {RELEASE_SCOPE.sharingLetter && <button
        type="button"
        className="sharing-letter-tool"
        onClick={onOpenSharing}
        aria-label="打开分享信"
      >
        <img className="sharing-envelope" src={sharingLetterEnvelopeImage} alt="" aria-hidden="true" />
      </button>}
      <div className={`eraser-companion poke-${pokeCycle} ${bubbleOpen ? 'is-speaking' : ''} is-${bubbleKind}`}>
        <div className="eraser-cloud-dialog" role="status" aria-live="polite" aria-hidden={!bubbleOpen}>
          {(bubbleKind === 'cup' || bubbleKind === 'eraser') && (
            <button
              type="button"
              className="eraser-dialog-close"
              onClick={() => {
                if (bubbleKind === 'eraser' && eraserMode) onToggleEraser(false);
                closeBubble();
              }}
              aria-label="收起软软说明"
            >×</button>
          )}
          <p>{bubbleKind === 'cup' ? cupMessage : (bubbleText || RUANRUAN_POKE_LINES[lineIndex])}</p>
          {bubbleKind === 'cup' && (
            <div className="warm-cloud-dialog-actions">
              {warmCloudSnapshot.status === 'idle' && <button type="button" onClick={onStartWarmCloud}>开始凝云</button>}
              {warmCloudSnapshot.status === 'running' && <button type="button" onClick={onPauseWarmCloud}>暂停一下</button>}
              {warmCloudSnapshot.status === 'paused' && (
                <>
                  <button type="button" onClick={onResumeWarmCloud}>继续凝云</button>
                  <button type="button" className="quiet" onClick={() => { onAbandonWarmCloud(); closeBubble(); }}>这轮放下</button>
                </>
              )}
              {warmCloudSnapshot.status === 'ready' && (
                <button type="button" onClick={() => { onBeginWarmCloudReflection(); closeBubble(); }}>去书里写复盘</button>
              )}
            </div>
          )}
        </div>
        <button
          type="button"
          className={`ruanruan-eraser-tool ${eraserMode ? 'is-correcting' : ''}`}
          onPointerDown={beginEraserHold}
          onPointerUp={finishEraserHold}
          onPointerCancel={cancelEraserHold}
          onPointerLeave={cancelEraserHold}
          onContextMenu={(event) => event.preventDefault()}
          onClick={(event) => { if (event.detail === 0) pokeEraser(); }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && event.shiftKey) {
              event.preventDefault();
              toggleEraser();
            }
          }}
          aria-label="戳一下软软橡皮；长按进入纠错"
        >
          <img className="eraser-fitted-seat" src={ruanruanEraserImage} alt="" aria-hidden="true" />
          <img src={ruanruanEraserImage} alt="软软云朵橡皮" />
        </button>
      </div>
        </div>
      <div className={`warm-cloud-cup-companion is-${warmCloudSnapshot.status} ${releasing ? 'is-releasing' : ''}`}>
        <button
          type="button"
          className="warm-cloud-cup-tool"
          onClick={explainWarmCloud}
          aria-label={warmCloudSnapshot.status === 'ready' ? '杯口有一朵云，写复盘并播撒' : '打开暖云杯水争气'}
        >
          <span className="warm-cloud-vapor" aria-hidden="true"><i /><i /><i /></span>
          <img className="warm-cloud-cup-base" src={warmCloudCupBaseImage} alt="映着朝霞与晚霞的暖云杯" />
          <img className="warm-cloud-ready-layer" src={warmCloudReadyOverlayImage} alt="" aria-hidden="true" />
          <span className="warm-cloud-count">☁ {warmCloudSnapshot.releasedClouds}</span>
        </button>
      </div>
      </div>
    </div>
  );
}

function SoundCollectionPanel({
  open,
  sounds,
  selectedSound,
  isPlaying,
  error,
  onChoose,
  onToggle,
  onClose,
}) {
  if (!open) return null;
  return (
    <div className="sound-collection-scrim" onClick={onClose}>
      <section
        className="sound-collection-panel"
        role="dialog"
        aria-modal="true"
        aria-label="海螺里藏着的声音"
        onClick={(event) => event.stopPropagation()}
      >
        <header>
          <div>
            <small>SOUNDS KEPT BY THE SEA</small>
            <h2>海螺里藏着的声音</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="收起声音页">×</button>
        </header>
        {sounds.length > 0 ? (
          <div className="collected-sound-list">
            {sounds.map((sound) => {
              const selected = selectedSound?.id === sound.id;
              const playing = selected && isPlaying;
              return (
                <article className={selected ? 'is-selected' : ''} key={sound.id}>
                  <div>
                    <h3>
                      {sound.title}
                      {sound.note && <span>（{sound.note}）</span>}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => selected ? onToggle() : onChoose(sound.id)}
                    aria-label={playing ? `暂停${sound.title}` : `播放${sound.title}`}
                  >
                    {playing ? 'Ⅱ' : '▶'}
                  </button>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="sound-collection-empty">
            <img src={soundShellImage} alt="" aria-hidden="true" />
            <p>声音还在赶来的路上。</p>
            <small>放进来的每一种声音，都会一直陪你，直到你亲手暂停。</small>
          </div>
        )}
        {error && <p className="sound-collection-error" role="alert">{error}</p>}
        {selectedSound && (
          <footer>
            <span>{isPlaying ? '正在听' : '已经暂停'} · {selectedSound.title}</span>
            <button type="button" onClick={onToggle} aria-label={isPlaying ? '暂停当前声音' : '继续播放当前声音'}>
              {isPlaying ? 'Ⅱ' : '▶'}
            </button>
          </footer>
        )}
      </section>
    </div>
  );
}

function BookFrame({
  children,
  onOpenPencil,
  pencilEnabled = false,
  onOpenTodos,
  todoIsToday = false,
  todoFilledCount = 0,
  todoCompletedCount = 0,
  eraserEnabled = false,
  eraserMode = false,
  onToggleEraser,
  cloudBalance = 0,
  warmCloudSnapshot,
  onStartWarmCloud,
  onPauseWarmCloud,
  onResumeWarmCloud,
  onAbandonWarmCloud,
  onBeginWarmCloudReflection,
  releasing,
  soundPanelOpen,
  sounds,
  selectedSound,
  soundPlaying,
  soundError,
  onOpenSounds,
  onChooseSound,
  onToggleSound,
  onCloseSounds,
  sharingPanelOpen,
  sharingState,
  sharingCurrentUserId,
  sharingDemoMode,
  incomingSharingLink,
  onOpenSharing,
  onCloseSharing,
  onSetSharingVisibility,
  onToggleSharingLike,
  onToggleSharingKaomoji,
  onRemoveSharingFriend,
  onCreateFriendInvite,
  onAcceptFriendInvite,
  onClearIncomingSharingLink,
  onUpdateSharingNickname,
  onCreateSharingLetter,
  onRevokeSharingLetter,
}) {
  return (
    <div className="book-frame">
      <div className="book-shell">{children}</div>
      <BookAccessories
        onOpenPencil={onOpenPencil}
        pencilEnabled={pencilEnabled}
        onOpenTodos={onOpenTodos}
        todoIsToday={todoIsToday}
        todoFilledCount={todoFilledCount}
        todoCompletedCount={todoCompletedCount}
        eraserEnabled={eraserEnabled}
        eraserMode={eraserMode}
        onToggleEraser={onToggleEraser}
        cloudBalance={cloudBalance}
        warmCloudSnapshot={warmCloudSnapshot}
        onStartWarmCloud={onStartWarmCloud}
        onPauseWarmCloud={onPauseWarmCloud}
        onResumeWarmCloud={onResumeWarmCloud}
        onAbandonWarmCloud={onAbandonWarmCloud}
        onBeginWarmCloudReflection={onBeginWarmCloudReflection}
        releasing={releasing}
        onOpenSounds={onOpenSounds}
        soundPlaying={soundPlaying}
        onOpenSharing={onOpenSharing}
      />
      <SoundCollectionPanel
        open={soundPanelOpen}
        sounds={sounds}
        selectedSound={selectedSound}
        isPlaying={soundPlaying}
        error={soundError}
        onChoose={onChooseSound}
        onToggle={onToggleSound}
        onClose={onCloseSounds}
      />
      {RELEASE_SCOPE.sharingLetter && <SharingLetterPanel
        open={sharingPanelOpen}
        state={sharingState}
        currentUserId={sharingCurrentUserId}
        demoMode={sharingDemoMode}
        incomingShareId={incomingSharingLink.shareLetter}
        incomingInviteId={incomingSharingLink.friendInvite}
        onClose={onCloseSharing}
        onSetVisibility={onSetSharingVisibility}
        onToggleLike={onToggleSharingLike}
        onToggleKaomoji={onToggleSharingKaomoji}
        onRemoveFriend={onRemoveSharingFriend}
        onCreateFriendInvite={onCreateFriendInvite}
        onAcceptFriendInvite={onAcceptFriendInvite}
        onClearIncomingLink={onClearIncomingSharingLink}
        onUpdateNickname={onUpdateSharingNickname}
        onCreateExternalShare={onCreateSharingLetter}
        onRevokeExternalShare={onRevokeSharingLetter}
      />}
    </div>
  );
}

export default function App() {
  const [initialSharingLink] = useState(readSharingLink);
  const sharingDemoMode = initialSharingLink.demoMode;
  const [bookStage, setBookStage] = useState(BOOK_STAGES.COVER);
  const [journals, setJournals] = useState(readJournals);
  const [currentJournal, setCurrentJournal] = useState(null);
  const [turning, setTurning] = useState(false);
  const [turnOverlay, setTurnOverlay] = useState(true);
  const [turnDirection, setTurnDirection] = useState('forward');
  const [turnSnapshot, setTurnSnapshot] = useState(null);
  const [turnUnderlay, setTurnUnderlay] = useState(null);
  const [clockNow, setClockNow] = useState(Date.now());
  const todayKey = getDateKey(new Date(clockNow));
  const [reflectionText, setReflectionText] = useState('');
  const [reflectionError, setReflectionError] = useState('');
  const [releasingCloud, setReleasingCloud] = useState(false);
  const [reflectionMode, setReflectionMode] = useState(false);
  const [pencilOpen, setPencilOpen] = useState(false);
  const [pencilMode, setPencilMode] = useState('record');
  const [quickNoteText, setQuickNoteText] = useState('');
  const [decorationTrayOpen, setDecorationTrayOpen] = useState(false);
  const [pencilError, setPencilError] = useState('');
  const [feedbackProcessing, setFeedbackProcessing] = useState(false);
  const [authorName, setAuthorName] = useState(() => readLocalText(AUTHOR_NAME_STORAGE_KEY));
  const [sharingPanelOpen, setSharingPanelOpen] = useState(() => Boolean(initialSharingLink.shareLetter || initialSharingLink.friendInvite));
  const [sharingCurrentUserId] = useState(initialSharingLink.role);
  const [incomingSharingLink, setIncomingSharingLink] = useState(initialSharingLink);
  const [sharingState, setSharingState] = useState(() => readSharingState(journals, authorName, sharingDemoMode));
  const [ruanruanNickname, setRuanruanNickname] = useState(() => readLocalText(RUANRUAN_NICKNAME_STORAGE_KEY));
  const [nicknameDraft, setNicknameDraft] = useState(() => readLocalText(RUANRUAN_NICKNAME_STORAGE_KEY));
  const [nicknameReply, setNicknameReply] = useState('');
  const [eraserMode, setEraserMode] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState(null);
  const [correctionText, setCorrectionText] = useState('');
  const [correctionError, setCorrectionError] = useState('');
  const [directoryEditing, setDirectoryEditing] = useState(false);
  const [pageToDelete, setPageToDelete] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [directoryWordDrafts, setDirectoryWordDrafts] = useState({});
  const [todoOpen, setTodoOpen] = useState(false);
  const [soundPanelOpen, setSoundPanelOpen] = useState(false);
  const [soundPlayer, setSoundPlayer] = useState({ selectedId: null, isPlaying: false });
  const [soundError, setSoundError] = useState('');
  const pageTurnLocked = pencilOpen || Boolean(editingEntryId) || reflectionMode || todoOpen || directoryEditing;
  const pageTurnLock = useRef(false);
  pageTurnLock.current = pageTurnLocked;
  const turnTimers = useRef([]);
  const pageGestureStart = useRef(null);
  const quickNoteInput = useRef(null);
  const correctionInput = useRef(null);
  const soundAudio = useRef(null);
  const cancelSoundFade = useRef(null);

  useEffect(() => () => turnTimers.current.forEach((timer) => window.clearTimeout(timer)), []);
  useEffect(() => () => {
    cancelSoundFade.current?.();
    soundAudio.current?.pause();
  }, []);
  useEffect(() => {
    const storageKey = sharingDemoMode ? SHARING_DEMO_STORAGE_KEY : SHARING_STORAGE_KEY;
    try {
      localStorage.setItem(storageKey, JSON.stringify(sharingState));
    } catch {
      // The interactive prototype still works for this session if local storage is unavailable.
    }
  }, [sharingDemoMode, sharingState]);
  useEffect(() => {
    if (sharingDemoMode) return;
    setSharingState((current) => syncOwnerJournalPages(current, 'local', journals));
  }, [journals, sharingDemoMode]);
  useEffect(() => {
    if (!soundPanelOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setSoundPanelOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [soundPanelOpen]);
  useEffect(() => {
    const timer = window.setInterval(() => setClockNow(Date.now()), 1000);
    const syncClock = () => setClockNow(Date.now());
    window.addEventListener('focus', syncClock);
    document.addEventListener('visibilitychange', syncClock);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', syncClock);
      document.removeEventListener('visibilitychange', syncClock);
    };
  }, []);

  useEffect(() => {
    setEraserMode(false);
    setEditingEntryId(null);
    setCorrectionText('');
    setCorrectionError('');
    setTodoOpen(false);
  }, [bookStage, currentJournal?.dateKey]);

  useEffect(() => {
    if (!pencilOpen && !reflectionMode) return;
    window.requestAnimationFrame(() => {
      document.querySelector('.pencil-writing-area, .warm-cloud-reflection')?.scrollIntoView({ block: 'nearest' });
    });
  }, [pencilOpen, pencilMode, reflectionMode]);

  const directoryEntries = useMemo(() => buildDirectoryEntries(journals), [journals]);
  const todayJournal = journals.find((journal) => journal.dateKey === todayKey && !journal.deletedAt) || blankJournal(todayKey);
  const warmCloudSnapshot = getWarmCloudRoundSnapshot(todayJournal, clockNow);
  const selectedSound = COLLECTED_SOUNDS.find((sound) => sound.id === soundPlayer.selectedId) || null;

  const startCollectedSound = async (sound) => {
    if (!sound) return;
    cancelSoundFade.current?.();
    const audio = soundAudio.current || new Audio();
    soundAudio.current = audio;
    audio.loop = true;
    audio.preload = 'auto';
    if (audio.dataset.soundId !== sound.id) {
      audio.pause();
      audio.src = sound.src;
      audio.dataset.soundId = sound.id;
      audio.load();
    }
    audio.volume = 0;
    setSoundError('');
    setSoundPlayer((current) => chooseCollectedSound(current, sound.id));
    try {
      await audio.play();
      cancelSoundFade.current = fadeSoundAudio(audio, 1);
    } catch {
      setSoundPlayer({ selectedId: sound.id, isPlaying: false });
      setSoundError('这段声音暂时没有播放出来，可以再点一次。');
    }
  };

  const chooseSound = (soundId) => {
    const sound = COLLECTED_SOUNDS.find((item) => item.id === soundId);
    const audio = soundAudio.current;
    if (!sound) return;
    if (audio && !audio.paused && audio.dataset.soundId !== sound.id) {
      cancelSoundFade.current?.();
      cancelSoundFade.current = fadeSoundAudio(audio, 0, 220, () => {
        audio.pause();
        startCollectedSound(sound);
      });
      return;
    }
    startCollectedSound(sound);
  };

  const toggleSound = () => {
    if (!selectedSound) return;
    const next = toggleCollectedSound(soundPlayer);
    const audio = soundAudio.current;
    setSoundPlayer(next);
    setSoundError('');
    if (!audio) {
      if (next.isPlaying) startCollectedSound(selectedSound);
      return;
    }
    cancelSoundFade.current?.();
    if (!next.isPlaying) {
      cancelSoundFade.current = fadeSoundAudio(audio, 0, 280, () => {
        audio.pause();
        audio.volume = 1;
      });
      return;
    }
    audio.volume = 0;
    audio.loop = true;
    audio.play()
      .then(() => { cancelSoundFade.current = fadeSoundAudio(audio, 1); })
      .catch(() => {
        setSoundPlayer({ selectedId: selectedSound.id, isPlaying: false });
        setSoundError('这段声音暂时没有播放出来，可以再点一次。');
      });
  };

  const persistJournal = (journal, { select = true } = {}) => {
    if (!journal.deletedAt && !journal.isDawnStarted) journal = activateJournalDay(journal, journals);
    localStorage.setItem(`ruanruan_journal_${journal.dateKey}`, JSON.stringify(journal));
    setJournals((existing) => {
      const found = existing.some((item) => item.dateKey === journal.dateKey);
      return found
        ? existing.map((item) => (item.dateKey === journal.dateKey ? journal : item))
        : [...existing, journal];
    });
    if (select) setCurrentJournal(journal);
  };

  const saveDailyTodo = (index, patch) => {
    if (!currentJournal || currentJournal.dateKey !== todayKey) return;
    persistJournal(updateJournalTodo(currentJournal, index, patch));
  };

  const captureTurnSnapshot = () => {
    const viewport = document.querySelector('.book-viewport');
    const page = Array.from(viewport?.children || []).find((node) => node.classList.contains('paper-page') || node.classList.contains('cover-page'));
    if (!page) return null;
    return {
      html: page.outerHTML,
      scrollTop: viewport?.scrollTop || 0,
      kind: page.classList.contains('cover-page') ? 'cover' : 'paper',
    };
  };

  const withPageTurn = (action, direction = 'forward', swapAt = 360, useOverlay = true) => {
    if (turning || pageTurnLock.current) return;
    const outgoingSnapshot = captureTurnSnapshot();
    playPaperFlipSound();
    setTurnDirection(direction);
    setTurnOverlay(useOverlay);
    setTurnUnderlay(null);
    setTurning(true);

    let changeTimer;
    if (direction === 'backward' && useOverlay) {
      setTurnUnderlay(outgoingSnapshot);
      action();
      resetBookViewportScroll();
      window.requestAnimationFrame(resetBookViewportScroll);
      changeTimer = window.setTimeout(() => {
        const incomingSnapshot = captureTurnSnapshot();
        setTurnSnapshot(incomingSnapshot);
      }, 0);
    } else if (direction === 'forward' && useOverlay) {
      setTurnSnapshot(outgoingSnapshot);
      action();
      resetBookViewportScroll();
      window.requestAnimationFrame(resetBookViewportScroll);
    } else {
      setTurnSnapshot(outgoingSnapshot);
      changeTimer = window.setTimeout(() => {
        action();
        resetBookViewportScroll();
        window.requestAnimationFrame(resetBookViewportScroll);
      }, swapAt);
    }
    const finishTimer = window.setTimeout(() => {
      setTurning(false);
      setTurnOverlay(true);
      setTurnSnapshot(null);
      setTurnUnderlay(null);
    }, Math.max(760, swapAt + 80));
    turnTimers.current = [changeTimer, finishTimer];
  };

  const openDirectory = (direction = 'backward') => withPageTurn(() => {
    setBookStage(BOOK_STAGES.DIRECTORY);
  }, direction);

  const openJournal = (journal, direction = 'forward') => withPageTurn(() => {
    setCurrentJournal(normalizeJournal(journal));
    setBookStage(BOOK_STAGES.JOURNAL);
  }, direction);

  const activateToday = () => {
    const source = todayJournal || blankJournal(todayKey);
    const activated = activateJournalDay(source, journals, new Date().toISOString());
    persistJournal(activated);
    withPageTurn(() => {
      setCurrentJournal(activated);
      setBookStage(BOOK_STAGES.JOURNAL);
    });
  };

  const beginDirectoryWordEditing = () => {
    setDirectoryWordDrafts(Object.fromEntries(
      directoryEntries
        .filter((entry) => !entry.isFirstMeeting)
        .map((entry) => [entry.dateKey, entry.directoryWord || '']),
    ));
    setDirectoryEditing(true);
  };

  const saveDirectoryWords = () => {
    setJournals((existing) => existing.map((journal) => {
      if (!directoryEntries.some(entry => entry.dateKey === journal.dateKey && !entry.isFirstMeeting)) return journal;
      const updated = updateJournalDirectoryWord(journal, directoryWordDrafts[journal.dateKey] || '');
      localStorage.setItem(`ruanruan_journal_${updated.dateKey}`, JSON.stringify(updated));
      if (currentJournal?.dateKey === updated.dateKey) setCurrentJournal(updated);
      return updated;
    }));
    setDirectoryEditing(false);
  };

  const confirmDeletePage = () => {
    if (!pageToDelete) return;
    try {
      persistJournal(deleteJournalPage(pageToDelete), { select: false });
      if (currentJournal?.dateKey === pageToDelete.dateKey) setCurrentJournal(null);
      setPageToDelete(null);
      setDeleteError('');
    } catch {
      setDeleteError('这次没有保存成功，书页还在。请稍后再试。');
    }
  };

  const finishGuide = () => {
    withPageTurn(() => {
      setBookStage(BOOK_STAGES.DIRECTORY);
    }, 'forward');
  };

  const pageGestureProps = (onPrevious, onNext) => ({
    onPointerDown: (event) => {
      if (turning || pageTurnLock.current || (event.pointerType === 'mouse' && event.button !== 0)) return;
      const interactive = Boolean(event.target.closest?.('button, input, textarea, select, a, label, [contenteditable], wx-component[behavior=editor]'));
      const rect = event.currentTarget.getBoundingClientRect();
      pageGestureStart.current = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
        width: rect.width,
        interactive,
      };
    },
    onPointerUp: (event) => {
      const start = pageGestureStart.current;
      pageGestureStart.current = null;
      if (!start || turning || pageTurnLock.current) return;
      const rect = event.currentTarget.getBoundingClientRect();
      const action = resolvePageGesture({
        startX: start.x,
        startY: start.y,
        endX: event.clientX - rect.left,
        endY: event.clientY - rect.top,
        width: start.width,
        interactive: start.interactive || Boolean(event.target.closest?.('button, input, textarea, select, a, label, [contenteditable], wx-component[behavior=editor]')),
      });
      if (action === 'next') onNext?.();
      if (action === 'previous') onPrevious?.();
    },
    onPointerCancel: () => {
      pageGestureStart.current = null;
    },
  });

  const persistWarmCloudJournal = (journal) => {
    const isViewingToday = bookStage === BOOK_STAGES.JOURNAL && currentJournal?.dateKey === todayKey;
    persistJournal(journal, { select: isViewingToday });
  };

  const ensureTodayForWarmCloud = () => {
    const source = todayJournal || blankJournal(todayKey);
    if (source.isDawnStarted) return source;
    const activated = activateJournalDay(source, journals, new Date().toISOString());
    playMorningChime();
    persistWarmCloudJournal(activated);
    return activated;
  };

  const startWarmCloud = () => {
    const now = Date.now();
    const source = ensureTodayForWarmCloud();
    const updated = startWarmCloudRound(source, now);
    playPopSound();
    persistWarmCloudJournal(updated);
    setClockNow(now);
  };

  const pauseWarmCloud = () => {
    if (!todayJournal) return;
    const now = Date.now();
    persistWarmCloudJournal(pauseWarmCloudRound(todayJournal, now));
    setClockNow(now);
  };

  const resumeWarmCloud = () => {
    if (!todayJournal) return;
    const now = Date.now();
    persistWarmCloudJournal(resumeWarmCloudRound(todayJournal, now));
    setClockNow(now);
  };

  const abandonWarmCloud = () => {
    if (!todayJournal) return;
    persistWarmCloudJournal(abandonWarmCloudRound(todayJournal));
    setReflectionMode(false);
    setReflectionText('');
    setReflectionError('');
  };

  const beginWarmCloudReflection = () => {
    if (!todayJournal || warmCloudSnapshot.status !== 'ready') return;
    setReflectionMode(true);
    setReflectionError('');
    if (bookStage === BOOK_STAGES.JOURNAL && currentJournal?.dateKey === todayKey) {
      resetBookViewportScroll();
      return;
    }
    openJournal(todayJournal, 'forward');
  };

  const releaseReadyCloud = () => {
    if (!todayJournal) return;
    const released = releaseWarmCloud(todayJournal, reflectionText, Date.now());
    if (!released.ok) {
      setReflectionError(released.error);
      return;
    }

    setReflectionError('');
    persistWarmCloudJournal(released.journal);
    setReflectionText('');
    setReflectionMode(false);
    setReleasingCloud(true);
    window.setTimeout(() => setReleasingCloud(false), 1100);
  };

  const openPencil = () => {
    if (bookStage !== BOOK_STAGES.JOURNAL || currentJournal?.dateKey !== todayKey) return;
    setEraserMode(false);
    setEditingEntryId(null);
    setPencilOpen((open) => !open);
    setPencilMode('record');
    setDecorationTrayOpen(false);
    setPencilError('');
  };

  const toggleEraserMode = (nextMode) => {
    const canCorrect = bookStage === BOOK_STAGES.JOURNAL && (currentJournal?.entries || []).length > 0;
    if (!canCorrect) return;
    setPencilOpen(false);
    setReflectionMode(false);
    setEditingEntryId(null);
    setCorrectionText('');
    setCorrectionError('');
    setDecorationTrayOpen(false);
    setEraserMode(Boolean(nextMode));
  };

  const beginEntryCorrection = (entry) => {
    if (!eraserMode) return;
    setEditingEntryId(entry.id);
    setCorrectionText(entry.rawText);
    setCorrectionError('');
  };

  const saveEntryCorrection = async () => {
    if (!currentJournal || !editingEntryId) return;
    let text;
    try { text = await correctionInput.current.read(); } catch { setCorrectionError('请等输入区准备好后再保存。'); return; }
    const result = updateJournalEntryText(currentJournal, editingEntryId, text);
    if (!result.ok) {
      setCorrectionError(result.error);
      return;
    }
    persistJournal(result.journal);
    setEditingEntryId(null);
    setCorrectionText('');
    setCorrectionError('');
    setEraserMode(false);
  };

  const saveQuickNote = async () => {
    if (!todayJournal) return;
    let text;
    try { text = await quickNoteInput.current.read(); } catch { setPencilError('请等输入区准备好后再保存。'); return; }
    const result = addQuickNote(todayJournal, text, Date.now());
    if (!result.ok) {
      setPencilError(result.error);
      return;
    }
    persistWarmCloudJournal(result.journal);
    setQuickNoteText('');
    setDecorationTrayOpen(false);
    setPencilError('');
    setPencilOpen(false);
  };

  const addQuickNoteKaomoji = (mark) => quickNoteInput.current?.insertText(mark);

  const saveAuthorName = (value) => {
    setAuthorName(value);
    try {
      if (value) localStorage.setItem(AUTHOR_NAME_STORAGE_KEY, value);
      else localStorage.removeItem(AUTHOR_NAME_STORAGE_KEY);
    } catch {
      // The field remains editable even when storage is unavailable.
    }
  };

  const saveRuanruanNickname = (event) => {
    event.preventDefault();
    const nickname = normalizeProfileName(nicknameDraft);
    setNicknameDraft(nickname);
    setRuanruanNickname(nickname);
    setNicknameReply(buildFirstNicknameReply(nickname));
    try {
      if (nickname) localStorage.setItem(RUANRUAN_NICKNAME_STORAGE_KEY, nickname);
      else localStorage.removeItem(RUANRUAN_NICKNAME_STORAGE_KEY);
    } catch {
      // The current session still keeps the chosen nickname.
    }
  };

  const askRuanruanForFeedback = async () => {
    if (!todayJournal || feedbackProcessing) return;
    const requestId = `feedback-${Date.now()}`;
    const pending = beginFeedbackRequest(todayJournal, requestId);
    if (!pending.ok) {
      setPencilError(pending.error);
      return;
    }

    setFeedbackProcessing(true);
    setPencilError('');
    persistWarmCloudJournal(pending.journal);
    const readLatestTodayJournal = (fallback) => {
      try {
        const stored = JSON.parse(localStorage.getItem(`ruanruan_journal_${todayKey}`));
        return stored?.dateKey ? normalizeJournal(stored) : fallback;
      } catch {
        return fallback;
      }
    };
    try {
      const reply = await requestRuanruanReply(
        pending.context.text,
        30,
        [],
        { allowLocalFallback: false, nickname: ruanruanNickname },
      );
      const latest = readLatestTodayJournal(pending.journal);
      const completed = completeFeedbackRequest(latest, requestId, reply);
      if (completed.ok) persistWarmCloudJournal(completed.journal);
      setPencilOpen(false);
    } catch (error) {
      const latest = readLatestTodayJournal(pending.journal);
      persistWarmCloudJournal(failFeedbackRequest(latest, requestId));
      setPencilError(error?.message === 'AI_CONSENT_REQUIRED' ? '已取消 AI 回应，记录和云端笔都保留着。' : '这次回应没有写下来，云端笔还亮着，可以再试一次。');
    } finally {
      setFeedbackProcessing(false);
    }
  };

  const openBookStage = (stage, direction) => withPageTurn(() => {
    setBookStage(stage);
  }, direction);

  const warmCloudAccessoryActions = {
    onStartWarmCloud: startWarmCloud,
    onPauseWarmCloud: pauseWarmCloud,
    onResumeWarmCloud: resumeWarmCloud,
    onAbandonWarmCloud: abandonWarmCloud,
    onBeginWarmCloudReflection: beginWarmCloudReflection,
  };
  const isViewingToday = bookStage === BOOK_STAGES.JOURNAL && currentJournal?.dateKey === todayKey;
  const openSharingLetter = () => {
    setSoundPanelOpen(false);
    setSharingPanelOpen(true);
  };
  const setSharingVisibility = (pageId, visibility) => {
    setSharingState((current) => setPageVisibility(current, sharingCurrentUserId, pageId, visibility));
  };
  const toggleSharingLike = (pageId) => {
    setSharingState((current) => toggleLike(current, sharingCurrentUserId, pageId));
  };
  const toggleSharingKaomoji = (pageId, mark) => {
    setSharingState((current) => toggleKaomojiReaction(current, sharingCurrentUserId, pageId, mark));
  };
  const removeSharingFriend = (friendId) => {
    setSharingState((current) => removeFriend(current, sharingCurrentUserId, friendId));
  };
  const createSharingFriendInvite = () => {
    const inviteId = `invite-${sharingCurrentUserId}-${Date.now()}`;
    setSharingState((current) => createFriendInvite(current, sharingCurrentUserId, inviteId).state);
    return inviteId;
  };
  const acceptSharingFriendInvite = (inviteId) => {
    setSharingState((current) => acceptFriendInvite(current, sharingCurrentUserId, inviteId).state);
  };
  const clearIncomingSharingLink = (kind) => {
    setIncomingSharingLink((current) => ({ ...current, [kind]: '' }));
    const url = new URL(window.location.href);
    url.searchParams.delete(kind);
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
  };
  const updateSharingNickname = (nickname) => {
    setSharingState((current) => ({
      ...current,
      profiles: {
        ...current.profiles,
        [sharingCurrentUserId]: {
          ...current.profiles[sharingCurrentUserId],
          nickname,
          avatarText: nickname.slice(0, 1),
        },
      },
    }));
  };
  const createSharingLetter = (pageId) => {
    const shareId = `letter-${sharingCurrentUserId}-${pageId}-${Date.now()}`;
    setSharingState((current) => createExternalShare(
      current,
      sharingCurrentUserId,
      pageId,
      shareId,
    ).state);
    return shareId;
  };
  const revokeSharingLetter = (shareId) => {
    setSharingState((current) => revokeExternalShare(current, sharingCurrentUserId, shareId));
  };
  const pencilAccessoryProps = {
    onOpenPencil: openPencil,
    pencilEnabled: isViewingToday,
    onOpenTodos: isViewingToday ? () => setTodoOpen(true) : activateToday,
    todoIsToday: isViewingToday,
    todoFilledCount: normalizeDailyTodos(currentJournal?.todos).filter((todo) => todo.text).length,
    todoCompletedCount: normalizeDailyTodos(currentJournal?.todos).filter((todo) => todo.completed).length,
    eraserEnabled: bookStage === BOOK_STAGES.JOURNAL && (currentJournal?.entries || []).length > 0,
    eraserMode,
    onToggleEraser: toggleEraserMode,
    cloudBalance: todayJournal?.cloudBalance || 0,
    soundPanelOpen,
    sounds: COLLECTED_SOUNDS,
    selectedSound,
    soundPlaying: soundPlayer.isPlaying,
    soundError,
    onOpenSounds: () => setSoundPanelOpen(true),
    onChooseSound: chooseSound,
    onToggleSound: toggleSound,
    onCloseSounds: () => setSoundPanelOpen(false),
    sharingPanelOpen,
    sharingState,
    sharingCurrentUserId,
    sharingDemoMode,
    incomingSharingLink,
    onOpenSharing: openSharingLetter,
    onCloseSharing: () => setSharingPanelOpen(false),
    onSetSharingVisibility: setSharingVisibility,
    onToggleSharingLike: toggleSharingLike,
    onToggleSharingKaomoji: toggleSharingKaomoji,
    onRemoveSharingFriend: removeSharingFriend,
    onCreateFriendInvite: createSharingFriendInvite,
    onAcceptFriendInvite: acceptSharingFriendInvite,
    onClearIncomingSharingLink: clearIncomingSharingLink,
    onUpdateSharingNickname: updateSharingNickname,
    onCreateSharingLetter: createSharingLetter,
    onRevokeSharingLetter: revokeSharingLetter,
  };

  if (bookStage === BOOK_STAGES.COVER) {
    return (
      <div className="app-scene book-scene cover-scene">
        <CloudCrown />
        <BookFrame
          {...pencilAccessoryProps}
          warmCloudSnapshot={warmCloudSnapshot}
          {...warmCloudAccessoryActions}
          releasing={releasingCloud}
        >
          <main
            className="book-viewport page-turn-surface"
            {...pageGestureProps(null, () => openBookStage(BOOK_STAGES.TITLE, 'forward'))}
          >
            <article className="cover-page">
              <img src={coverImage} alt="云边手账本封面" />
              <button type="button" className="cover-open-corner" onClick={() => openBookStage(BOOK_STAGES.TITLE, 'forward')}>翻开</button>
            </article>
          </main>
        </BookFrame>
        <BookTurnLayer active={turning && turnOverlay} direction={turnDirection} snapshot={turnSnapshot} underlay={turnUnderlay} />
      </div>
    );
  }

  if (bookStage === BOOK_STAGES.TITLE) {
    return (
      <div className="app-scene book-scene">
        <CloudCrown />
        <BookFrame
          {...pencilAccessoryProps}
          warmCloudSnapshot={warmCloudSnapshot}
          {...warmCloudAccessoryActions}
          releasing={releasingCloud}
        >
          <main
            className="book-viewport title-page-viewport page-turn-surface"
            {...pageGestureProps(
              () => openBookStage(BOOK_STAGES.COVER, 'backward'),
              () => openBookStage(BOOK_STAGES.PREFACE, 'forward'),
            )}
          >
            <article className="paper-page title-paper">
              <PageEdgeButton disabled={pageTurnLocked} side="previous" onClick={() => openBookStage(BOOK_STAGES.COVER, 'backward')} label="翻回封面" />
              <PageEdgeButton disabled={pageTurnLocked} side="next" onClick={() => openBookStage(BOOK_STAGES.PREFACE, 'forward')} label="翻到前言" />
              <img className="title-page-artwork" src={flyleafArtwork} alt="" aria-hidden="true" />
              <p className="visually-hidden">
                想认真做完的小事，还没想好说给谁的心事，陪我走过岁月，一天一天，待我写进书页，一页一页。
                我们不只是活着，也在好好生活づ♡ど，所以这本书的作者，不是余华。哈哈。
                是我最熟悉的老己，名字叫。
              </p>
              <input
                className="title-page-author-input"
                type="text"
                value={authorName}
                maxLength={16}
                placeholder="本名或笔名都可以"
                onChange={(event) => saveAuthorName(event.target.value)}
                aria-label="这本手账本的作者"
                autoComplete="off"
                spellCheck="false"
              />
            </article>
          </main>
        </BookFrame>
        <BookTurnLayer active={turning && turnOverlay} direction={turnDirection} snapshot={turnSnapshot} underlay={turnUnderlay} />
      </div>
    );
  }

  if (bookStage === BOOK_STAGES.PREFACE) {
    return (
      <div className="app-scene book-scene">
        <CloudCrown />
        <BookFrame
          {...pencilAccessoryProps}
          warmCloudSnapshot={warmCloudSnapshot}
          {...warmCloudAccessoryActions}
          releasing={releasingCloud}
        >
          <main
            className="book-viewport preface-scroll page-turn-surface"
            {...pageGestureProps(
              () => openBookStage(BOOK_STAGES.TITLE, 'backward'),
              () => openBookStage(BOOK_STAGES.GUIDE, 'forward'),
            )}
          >
            <article className="paper-page preface-paper">
              <PageEdgeButton disabled={pageTurnLocked} side="previous" onClick={() => openBookStage(BOOK_STAGES.TITLE, 'backward')} label="翻回扉页" />
              <PageEdgeButton disabled={pageTurnLocked} side="next" onClick={() => openBookStage(BOOK_STAGES.GUIDE, 'forward')} label="翻到使用说明" />
              <header className="preface-heading">
                <small>PREFACE</small>
                <h1>前言</h1>
                <p className="preface-scroll-hint">（往下滑）</p>
              </header>
              <img className="preface-comic-image" src={prefaceComicImage} alt="软软从云边手账本里出现，并说是本云捡到了一只不太省心的人类" />
              <section className="preface-live-area" aria-label="设置软软对你的称呼">
                <p className="nickname-question">希望软软怎么叫你？</p>
                <form className="nickname-form" onSubmit={saveRuanruanNickname}>
                  <input
                    type="text"
                    value={nicknameDraft}
                    maxLength={12}
                    placeholder="写一个只有熟人才会叫的名字"
                    onChange={(event) => {
                      setNicknameDraft(event.target.value);
                      setNicknameReply('');
                    }}
                    aria-label="软软对你的称呼"
                  />
                  <button type="submit">好，软软就这样叫我</button>
                </form>
                <p className={`nickname-reply ${nicknameReply ? 'is-visible' : ''}`} role="status" aria-live="polite">
                  {nicknameReply.replace('。（', '。\n（')}
                </p>
                <small className="nickname-edit-note">以后想换个叫法，再翻回来告诉本云。</small>
              </section>
            </article>
          </main>
        </BookFrame>
        <BookTurnLayer active={turning && turnOverlay} direction={turnDirection} snapshot={turnSnapshot} underlay={turnUnderlay} />
      </div>
    );
  }

  if (RELEASE_SCOPE.introduction && bookStage === BOOK_STAGES.GUIDE) {
    return (
      <div className="app-scene book-scene">
        <CloudCrown />
        <BookFrame
          {...pencilAccessoryProps}
          warmCloudSnapshot={warmCloudSnapshot}
          {...warmCloudAccessoryActions}
          releasing={releasingCloud}
        >
          <main
            className="book-viewport page-turn-surface"
            {...pageGestureProps(
              () => openBookStage(BOOK_STAGES.PREFACE, 'backward'),
              finishGuide,
            )}
          >
            <article className="paper-page guide-paper">
              <PageEdgeButton disabled={pageTurnLocked} side="previous" onClick={() => openBookStage(BOOK_STAGES.PREFACE, 'backward')} label="翻回前言" />
              <PageEdgeButton disabled={pageTurnLocked} side="next" onClick={finishGuide} label="翻到目录" />
              <div className="tool-guide-scroll">
                <header className="preface-heading"><small>GUIDE</small><h1>说明</h1><p className="preface-scroll-hint">（往下滑）</p></header>
                <img className="tool-guide-art" src={guideUpper} alt="软软变成橡皮陪在桌上。轻戳互动，长按后点文字纠错；点铅笔记录，点便利贴记待办。" />
                <img className="tool-guide-art" src={guideLower} alt="海螺播放声音；暖云杯半小时凝云，写复盘并播撒后获得一次软软回应。往前翻或从目录找回旧日记录。本云没忘，你看，还在这页呢。" />
                <button className="ink-action" type="button" onClick={finishGuide}>翻到目录　›</button>
              </div>
            </article>
          </main>
        </BookFrame>
        <BookTurnLayer active={turning && turnOverlay} direction={turnDirection} snapshot={turnSnapshot} underlay={turnUnderlay} />
      </div>
    );
  }

  if (bookStage === BOOK_STAGES.DIRECTORY) {
    const firstOpenedPage = directoryEntries[0];
    const openFirstPageFromDirectory = () => firstOpenedPage ? openJournal(firstOpenedPage, 'forward') : activateToday();
    return (
      <div className="app-scene book-scene">
        <CloudCrown />
        <BookFrame
          {...pencilAccessoryProps}
          warmCloudSnapshot={warmCloudSnapshot}
          {...warmCloudAccessoryActions}
          releasing={releasingCloud}
        >
          <main
            className="book-viewport page-turn-surface"
            {...pageGestureProps(
              () => withPageTurn(() => setBookStage(BOOK_STAGES.GUIDE), 'backward'),
              openFirstPageFromDirectory,
            )}
          >
            <article className="paper-page new-directory-paper">
              <PageEdgeButton disabled={pageTurnLocked} side="previous" onClick={() => openBookStage(BOOK_STAGES.GUIDE, 'backward')} label="翻回使用说明" />
              <PageEdgeButton disabled={pageTurnLocked} side="next" onClick={openFirstPageFromDirectory} label="翻到第 01 页" />
              <header className="new-directory-heading ruled-copy">
                <small>CONTENTS</small>
                <h1>目录</h1>
                <p>{DIRECTORY_EPIGRAPH}</p>
                <p className="directory-word-hint">（一天结束时，用一个词给今天落款）</p>
                <button
                  type="button"
                  className={`directory-edit-toggle ${directoryEditing ? 'is-editing' : ''}`}
                  onClick={directoryEditing ? saveDirectoryWords : beginDirectoryWordEditing}
                >
                  {directoryEditing ? '完成' : '✎ 整理书页'}
                </button>
              </header>
              <section className="new-directory-list" aria-label="手账目录">
                {directoryEntries.map((entry) => directoryEditing ? (
                  <div key={entry.dateKey} className="new-directory-row is-editing">
                    <b>{entry.sequence}</b>
                    <span className="directory-entry-main">
                      <CalendarDays className="calendar-mark" size={15} />
                      <strong>{entry.dateDisplay}</strong>
                      {entry.isFirstMeeting ? (
                        <em>初见</em>
                      ) : (
                        <input
                          type="text"
                          className="directory-word-input"
                          value={directoryWordDrafts[entry.dateKey] || ''}
                          maxLength={4}
                          placeholder="写一个词"
                          onChange={(event) => setDirectoryWordDrafts((current) => ({
                            ...current,
                            [entry.dateKey]: event.target.value,
                          }))}
                          aria-label={`${entry.dateDisplay}的一日一词`}
                        />
                      )}
                    </span>
                    <button type="button" className="directory-delete-button" aria-label={`删除 ${entry.dateDisplay} 的书页`} onClick={() => { setDeleteError(''); setPageToDelete(entry); }}>删除</button>
                  </div>
                ) : (
                  <button
                    key={entry.dateKey}
                    type="button"
                    className="new-directory-row"
                    onClick={() => openJournal(entry, 'forward')}
                  >
                    <b>{entry.sequence}</b>
                    <span className="directory-entry-main">
                      <CalendarDays className="calendar-mark" size={15} />
                      <strong>{entry.dateDisplay}</strong>
                      {entry.title && <em>{entry.title}</em>}
                    </span>
                  </button>
                ))}
                {directoryEntries.length === 0 && <p className="directory-empty">写下的日子，会留在这里。</p>}
              </section>
              {pageToDelete && <section className="page-delete-confirm" role="dialog" aria-modal="true" aria-label="删除书页">
                <p>删除 {pageToDelete.dateDisplay} 的书页？</p>
                <p>这一天的记录和待办将从书中移除，并同步到云端。云端历史备份暂时保留。其他日期不受影响。</p>
                {deleteError && <p className="form-error">{deleteError}</p>}
                <button type="button" onClick={() => setPageToDelete(null)}>保留书页</button>
                <button type="button" onClick={confirmDeletePage}>删除这页</button>
              </section>}
            </article>
          </main>
        </BookFrame>
        <BookTurnLayer active={turning && turnOverlay} direction={turnDirection} snapshot={turnSnapshot} underlay={turnUnderlay} />
      </div>
    );
  }

  const previousPage = currentJournal ? getAdjacentOpenedPage(journals, currentJournal.dateKey, -1) : null;
  const nextPage = currentJournal ? getAdjacentOpenedPage(journals, currentJournal.dateKey, 1) : null;
  const journalHeading = getJournalDateHeading(currentJournal?.dateKey);

  return (
    <div className="app-scene book-scene journal-scene">
      <CloudCrown />
      <BookFrame
        {...pencilAccessoryProps}
        warmCloudSnapshot={warmCloudSnapshot}
        {...warmCloudAccessoryActions}
        releasing={releasingCloud}
      >
        <main
          className="book-viewport journal-scroll page-turn-surface"
          {...pageGestureProps(
            () => previousPage ? openJournal(previousPage, 'backward') : openDirectory('backward'),
            () => nextPage && openJournal(nextPage, 'forward'),
          )}
        >
        <article className="paper-page journal-paper">
          <div className="journal-paper-marks" aria-hidden="true" />
          <PageEdgeButton disabled={pageTurnLocked}
            side="previous"
            onClick={() => previousPage ? openJournal(previousPage, 'backward') : openDirectory('backward')}
            label={previousPage ? `翻到第 ${formatJournalPageNumber(previousPage.pageNumber)} 页` : '翻回目录'}
          />
          {nextPage && (
            <PageEdgeButton disabled={pageTurnLocked}
              side="next"
              onClick={() => openJournal(nextPage, 'forward')}
              label={`翻到第 ${formatJournalPageNumber(nextPage.pageNumber)} 页`}
            />
          )}

          <header className="journal-heading">
            <div className="page-date-ink">
              <strong>{journalHeading.date}</strong>
              <span>{journalHeading.weekday}</span>
            </div>
            <span className="top-page-number">{formatJournalPageNumber(directoryEntries.find(entry => entry.dateKey === currentJournal.dateKey)?.pageNumber || directoryEntries.length + 1)}</span>
          </header>

          {(currentJournal.entries || []).length > 0 && (
            <section className={`journal-writing ${eraserMode ? 'is-eraser-mode' : ''}`}>
              {currentJournal.entries.map((entry) => {
                const durationLabel = getJournalEntryDurationLabel(entry);
                const isEditing = editingEntryId === entry.id;
                return (
                  <article className={`written-entry ${isEditing ? 'is-editing' : ''}`} key={entry.id}>
                    <header className={`entry-time-line ${entry.kind === 'cloudReflection' ? 'is-cloud-reflection' : ''}`}>
                      <time>{getJournalEntryTimeLabel(entry)}</time>
                      {durationLabel && <><i aria-hidden="true">·</i><span className="entry-duration">{durationLabel}</span></>}
                    </header>
                    {isEditing ? (
                      <div className="entry-correction-area ink-reveal">
                        <InlineNoteInput key={entry.id} ref={correctionInput} initialValue={correctionText} onChange={(text) => {setCorrectionText(text); setCorrectionError('');}} onError={setCorrectionError} />
                        {correctionError && <p className="form-error">{correctionError}</p>}
                        <div className="entry-correction-actions">
                          <button type="button" onClick={() => { setEditingEntryId(null); setCorrectionError(''); }}>先不改</button>
                          <button type="button" className="ink-action" onClick={saveEntryCorrection}>改好了</button>
                        </div>
                      </div>
                    ) : eraserMode ? (
                      <button type="button" className="editable-entry-text" onClick={() => beginEntryCorrection(entry)}>
                        <InlineNoteText text={entry.rawText} />
                      </button>
                    ) : (
                      <p><InlineNoteText text={entry.rawText} /></p>
                    )}
                    {!currentJournal.isSunsetFinished && entry.liveReply && <aside className="ai-handwritten-annotation">{entry.liveReply}</aside>}
                  </article>
                );
              })}
            </section>
          )}

          {pencilOpen && currentJournal.dateKey === todayKey && (
            <section className="pencil-writing-area ink-reveal" aria-label="云端笔写作区">
              <nav className="pencil-choice-strip" aria-label="铅笔功能">
                <button
                  type="button"
                  className={pencilMode === 'record' ? 'is-active' : ''}
                  onClick={() => { setPencilMode('record'); setPencilError(''); }}
                >
                  随手记录
                </button>
                <button
                  type="button"
                  className={pencilMode === 'feedback' ? 'is-active' : ''}
                  onClick={() => { setPencilMode('feedback'); setDecorationTrayOpen(false); setPencilError(''); }}
                  disabled={(todayJournal?.cloudBalance || 0) < 1}
                >
                  云端回应　✦ {todayJournal?.cloudBalance || 0}
                </button>
              </nav>
              {pencilMode === 'record' ? (
                <>
                  <InlineNoteInput ref={quickNoteInput} initialValue={quickNoteText} onChange={(text) => {setQuickNoteText(text); setPencilError('');}} onError={setPencilError} />
                  <div className="pencil-compose-footer">
                    <button
                      type="button"
                      className="decoration-toggle"
                      aria-expanded={decorationTrayOpen}
                      aria-controls="quick-note-decoration-tray"
                      onClick={() => setDecorationTrayOpen((open) => !open)}
                    >
                      <span aria-hidden="true">✦</span>
                      添点小记号
                    </button>
                    <div className="pencil-writing-actions">
                      <button type="button" onClick={() => { setPencilOpen(false); setDecorationTrayOpen(false); }}>先不写</button>
                      <button type="button" className="ink-action" onClick={saveQuickNote}>写进这一页</button>
                    </div>
                  </div>
                  {decorationTrayOpen && (
                    <section id="quick-note-decoration-tray" className="quick-note-decoration-tray" aria-label="添点小记号">
                      <div className="decoration-choice-row sticker-choice-row" role="group" aria-label="软软表情">
                        <small>软软</small><div>{INLINE_STICKERS.map(sticker => <button type="button" key={sticker.id} aria-label={`插入软软${sticker.label}`} onClick={() => quickNoteInput.current?.insertSticker(sticker)}><img src={sticker.src} alt={sticker.label} /></button>)}</div>
                      </div>
                      <div className="decoration-choice-row" role="group" aria-label="颜文字">
                        <small>颜文字</small>
                        <div>
                          {QUICK_NOTE_KAOMOJI.map((mark) => (
                            <button type="button" key={mark} onClick={() => addQuickNoteKaomoji(mark)} aria-label={`插入 ${mark}`}>
                              {mark}
                            </button>
                          ))}
                        </div>
                      </div>
                    </section>
                  )}
                </>
              ) : (
                <div className="feedback-preview">
                  <p>写都写了，给本云看看。做得好，本云会认；卡住了，也陪你理一理。</p>
                  <button type="button" className="ink-action" onClick={askRuanruanForFeedback} disabled={feedbackProcessing}>
                    {feedbackProcessing ? '本云正在看……' : '给本云看看'}
                  </button>
                </div>
              )}
              {pencilError && <p className="form-error">{pencilError}</p>}
            </section>
          )}

          {reflectionMode && currentJournal.dateKey === todayKey && warmCloudSnapshot.status === 'ready' && (
            <section className="warm-cloud-reflection ink-reveal" aria-label="这朵云的文字复盘">
              <header>
                <small>杯口的云 · 第 {warmCloudSnapshot.releasedClouds + 1} 朵</small>
                <h2>把这半小时写进书里</h2>
              </header>
              <p>写下你推进了什么、卡在哪里，或者下一步准备做什么。</p>
              <textarea
                autoFocus
                rows={5}
                value={reflectionText}
                onChange={(event) => { setReflectionText(event.target.value); setReflectionError(''); }}
                placeholder="这半小时，我……"
              />
              {reflectionError && <p className="form-error">{reflectionError}</p>}
              <div className="warm-cloud-reflection-actions">
                <button type="button" onClick={() => setReflectionMode(false)}>先合上，云会等我</button>
                <button type="button" className="ink-action" onClick={releaseReadyCloud} disabled={releasingCloud}>
                  {releasingCloud ? '正在播撒…' : '写好了，播撒这朵云'}
                </button>
              </div>
            </section>
          )}

        </article>
        </main>
      </BookFrame>
      {todoOpen && currentJournal.dateKey === todayKey && (
        <div className="daily-todo-scrim" onClick={() => setTodoOpen(false)}>
          <section
            className="daily-todo-panel"
            role="dialog"
            aria-modal="true"
            aria-label="今天想做的小事"
            onClick={(event) => event.stopPropagation()}
          >
            <header>
              <div>
                <small>TODAY'S LITTLE THINGS</small>
                <h2>今天想做的小事</h2>
              </div>
              <button type="button" onClick={() => setTodoOpen(false)} aria-label="收起今日小事">×</button>
            </header>
            <div className="daily-todo-list">
              {normalizeDailyTodos(currentJournal.todos).map((todo, index) => (
                <label className={todo.completed ? 'is-completed' : ''} key={todo.id}>
                  <button
                    type="button"
                    className="daily-todo-check"
                    onClick={() => saveDailyTodo(index, { completed: !todo.completed })}
                    aria-label={todo.completed ? `取消完成第 ${index + 1} 件小事` : `完成第 ${index + 1} 件小事`}
                    disabled={!todo.text}
                  >
                    {todo.completed ? '✓' : ''}
                  </button>
                  <input
                    type="text"
                    value={todo.text}
                    maxLength={40}
                    placeholder={`第 ${DAILY_TODO_MATH_LABELS[index]} 件小事……`}
                    onChange={(event) => saveDailyTodo(index, { text: event.target.value })}
                    aria-label={`第 ${index + 1} 件今日小事`}
                  />
                </label>
              ))}
            </div>
            <p>写下就会留在今天，不用另外保存。</p>
          </section>
        </div>
      )}
      <BookTurnLayer active={turning && turnOverlay} direction={turnDirection} snapshot={turnSnapshot} underlay={turnUnderlay} />
    </div>
  );
}
