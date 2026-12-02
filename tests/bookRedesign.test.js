import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

import * as journalBookModel from '../src/utils/journalBookModel.js';
import * as aiEngine from '../src/utils/aiEngine.js';

const { TSUNDERE_POKE_QUOTES } = aiEngine;

const {
  BOOK_STAGES,
  DIRECTORY_EPIGRAPH,
  activateJournalDay,
  buildDirectoryEntries,
  getNextBookStage,
} = journalBookModel;

const appSource = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const cssSource = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const soundSource = readFileSync(new URL('../src/utils/soundEffects.js', import.meta.url), 'utf8');
const soundLicenses = readFileSync(new URL('../public/sounds/LICENSES.md', import.meta.url), 'utf8');
const flyleafArtwork = new URL('../src/assets/generated/flyleaf-ownership-page-v1.png', import.meta.url);
const prefaceCharacterComic = new URL('../src/assets/generated/preface-character-comic-v4.png', import.meta.url);
const journalPaperMarks = new URL('../src/assets/journal-paper-marks.svg', import.meta.url);

test('dated pages use the shared journal timestamp semantics', () => {
  assert.match(appSource, /getJournalEntryTimeLabel\(entry\)/);
});

test('dated writing grows before the pencil and cloud editors instead of being pushed below them', () => {
  const writingIndex = appSource.indexOf('journal-writing');
  const pencilIndex = appSource.indexOf('pencilOpen && currentJournal.dateKey');
  const reflectionIndex = appSource.indexOf('reflectionMode && currentJournal.dateKey');

  assert.notEqual(writingIndex, -1);
  assert.ok(writingIndex < pencilIndex);
  assert.ok(writingIndex < reflectionIndex);
});

test('the cloud response invitation speaks as Ruanruan and never revives the old magic-pencil label', () => {
  assert.match(appSource, /写都写了，给本云看看/);
  assert.match(appSource, /做得好，本云会认；卡住了，也陪你理一理/);
  assert.match(appSource, /给本云看看/);
  assert.match(appSource, /本云正在看/);
  assert.doesNotMatch(appSource, /神笔|请软软回应/);
});

test('Ruanruan keeps short-tap humor and gains a long-press correction mode without delete controls', () => {
  assert.match(appSource, /onPointerDown=\{beginEraserHold\}/);
  assert.match(appSource, /onPointerUp=\{finishEraserHold\}/);
  assert.match(appSource, /onToggleEraser/);
  assert.match(appSource, /updateJournalEntryText/);
  assert.match(appSource, /改好了/);
  assert.doesNotMatch(appSource, /删除这条|确认删除|deleteJournalEntry/);
});

test('the journal page removes the fake title gap and groups time with a quiet written duration', () => {
  assert.match(cssSource, /\.journal-heading[^{]*\{[^}]*min-height:\s*30px/s);
  assert.match(cssSource, /\.written-entry[^{]*\{[^}]*min-height:\s*60px[^}]*margin:\s*0\s*;/s);
  assert.match(cssSource, /\.written-entry header[^{]*\{[^}]*justify-content:\s*flex-start/s);
  assert.match(appSource, /getJournalEntryDurationLabel\(entry\)/);
});

test('journal time, focus duration and Ruanruan annotation read as three intentional inks', () => {
  assert.match(appSource, /entry-time-line \$\{entry\.kind === 'cloudReflection' \? 'is-cloud-reflection' : ''\}/);
  assert.match(appSource, /className="entry-duration"/);
  assert.match(cssSource, /--font-time:[^;]+;/);
  assert.match(cssSource, /--font-note:[^;]+;/);
  assert.match(cssSource, /\.entry-time-line time[^{]*\{[^}]*font-variant-numeric:\s*tabular-nums/s);
  assert.match(cssSource, /\.entry-time-line\.is-cloud-reflection \.entry-duration[^{]*\{[^}]*color:\s*var\(--focus-ink\)/s);
  assert.match(cssSource, /\.ai-handwritten-annotation[^{]*\{[^}]*font-family:\s*var\(--font-note\)/s);
  assert.match(cssSource, /\.ai-handwritten-annotation::after[^{]*\{[^}]*border-left/s);
});

test('everything the user writes keeps the same handwriting as the flyleaf author name', () => {
  assert.match(cssSource, /--font-user-ink:\s*"HanziPen SC"[^;]+;/);
  assert.match(cssSource, /\.title-page-author-input[^{]*\{[^}]*font:\s*clamp\(12px, calc\(var\(--book-width\) \* 0\.04\), 14px\)\/1\.5 var\(--font-user-ink\)/s);
  assert.match(cssSource, /\.written-entry > p[^{]*\{[^}]*font:\s*15px\/30px var\(--font-user-ink\)/s);
  assert.match(cssSource, /\.editable-entry-text[^{]*\{[^}]*font:\s*15px\/30px var\(--font-user-ink\)/s);
  assert.match(cssSource, /\.entry-correction-area textarea[^{]*\{[^}]*font:\s*15px\/30px var\(--font-user-ink\)/s);
  assert.match(cssSource, /\.warm-cloud-reflection textarea[^{]*\{[^}]*font:\s*15px\/30px var\(--font-user-ink\)/s);
  assert.match(cssSource, /\.pencil-writing-area textarea[^{]*\{[^}]*font:\s*15px\/var\(--baseline\) var\(--font-user-ink\)/s);
});

test('quick notes offer kaomoji and confirmed Ruanruan inline PNGs', () => {
  assert.match(appSource, /添点小记号/);
  assert.match(appSource, /className="quick-note-decoration-tray"/);
  assert.match(appSource, /aria-label="颜文字"/);
  assert.match(appSource, /insertText\(mark\)/);
  assert.match(appSource, /aria-label="软软表情"/);
  assert.match(appSource, /InlineNoteText text=\{entry.rawText\}/);
  assert.match(cssSource, /\.quick-note-decoration-tray/);
  assert.doesNotMatch(appSource, /小贴纸|JOURNAL_STICKERS|JournalStickerStrip|toggleQuickNoteSticker|entry-sticker-strip/);
  assert.match(cssSource, /\.inline-ruanruan-sticker/);
});

test('the book keeps front matter and the approved illustrated guide', () => {
  assert.equal(BOOK_STAGES.COVER, 'cover');
  assert.equal(BOOK_STAGES.TITLE, 'title');
  assert.equal(BOOK_STAGES.PREFACE, 'preface');
  assert.equal(BOOK_STAGES.GUIDE, 'guide');
  assert.equal(BOOK_STAGES.WELCOME, undefined);
  assert.equal(getNextBookStage(BOOK_STAGES.COVER), BOOK_STAGES.TITLE);
  assert.equal(getNextBookStage(BOOK_STAGES.TITLE), BOOK_STAGES.PREFACE);
  assert.equal(getNextBookStage(BOOK_STAGES.PREFACE), BOOK_STAGES.DIRECTORY);
  assert.equal(getNextBookStage(BOOK_STAGES.GUIDE), BOOK_STAGES.DIRECTORY);
  assert.match(appSource, /useState\(BOOK_STAGES\.COVER\)/);
  assert.match(appSource, /yunbian-cover-v1\.png/);
  assert.ok(existsSync(prefaceCharacterComic));
  assert.match(appSource, /preface-character-comic-v4\.png/);
  assert.doesNotMatch(appSource, /preface-comic-fullpage-concept-v3\.png/);
  assert.doesNotMatch(appSource, /preface-01-welcome\.jpg/);
  assert.match(appSource, /flyleaf-ownership-page-v1\.png/);
  assert.match(appSource, /<h1>前言<\/h1>/);
  assert.match(appSource, /<h1>说明<\/h1>/);
});

test('the illustrated flyleaf fills the fixed book page without adding a scroll surface', () => {
  assert.ok(existsSync(flyleafArtwork));
  assert.match(appSource, /className="book-viewport title-page-viewport page-turn-surface"/);
  assert.match(appSource, /<img className="title-page-artwork" src=\{flyleafArtwork\} alt="" aria-hidden="true" \/>/);
  assert.doesNotMatch(appSource, /<h1>扉页<\/h1>|<small>FLYLEAF<\/small>/);
  assert.match(cssSource, /\.title-page-viewport[^{]*\{[^}]*overflow:\s*hidden/s);
  assert.match(cssSource, /\.title-paper[^{]*\{[^}]*height:\s*100%[^}]*min-height:\s*0[^}]*padding:\s*0[^}]*overflow:\s*hidden/s);
  assert.match(cssSource, /\.title-page-artwork[^{]*\{[^}]*width:\s*100%[^}]*height:\s*100%[^}]*object-fit:\s*cover/s);
});

test('the live author name sits over the generated signature line and keeps local editing', () => {
  assert.match(appSource, /className="title-page-author-input"/);
  assert.match(appSource, /value=\{authorName\}/);
  assert.match(appSource, /onChange=\{\(event\) => saveAuthorName\(event\.target\.value\)\}/);
  assert.match(cssSource, /\.title-page-author-input[^{]*\{[^}]*position:\s*absolute[^}]*border:\s*0[^}]*background:\s*transparent/s);
});

test('the sparse cloud crown remains in the shared sky across every book stage', () => {
  assert.match(appSource, /top-cloud-crown-v1\.png/);
  assert.match(appSource, /function CloudCrown\(\)/);
  assert.equal((appSource.match(/className="cover-cloud-crown"/g) || []).length, 1);
  assert.equal((appSource.match(/<CloudCrown \/>/g) || []).length, 6);
  assert.match(appSource, /BOOK_STAGES\.COVER[\s\S]*?<div className="app-scene book-scene cover-scene">[\s\S]*?<CloudCrown \/>[\s\S]*?<BookFrame/s);
  assert.match(appSource, /BOOK_STAGES\.TITLE[\s\S]*?<div className="app-scene book-scene">[\s\S]*?<CloudCrown \/>[\s\S]*?<BookFrame/s);
  assert.match(appSource, /BOOK_STAGES\.PREFACE[\s\S]*?<div className="app-scene book-scene">[\s\S]*?<CloudCrown \/>[\s\S]*?<BookFrame/s);
  assert.match(appSource, /BOOK_STAGES\.GUIDE[\s\S]*?<div className="app-scene book-scene">[\s\S]*?<CloudCrown \/>[\s\S]*?<BookFrame/s);
  assert.match(appSource, /BOOK_STAGES\.DIRECTORY[\s\S]*?<div className="app-scene book-scene">[\s\S]*?<CloudCrown \/>[\s\S]*?<BookFrame/s);
  assert.match(appSource, /className="app-scene book-scene journal-scene">[\s\S]*?<CloudCrown \/>[\s\S]*?<BookFrame/s);
  assert.match(cssSource, /\.cover-cloud-crown[^{]*\{[^}]*position:\s*absolute[^}]*top:\s*0[^}]*pointer-events:\s*none/s);
  assert.match(cssSource, /\.cover-cloud-crown[^{]*\{[^}]*z-index:\s*0/s);
  assert.match(cssSource, /\.cover-cloud-crown[^{]*\{[^}]*-webkit-mask-image:\s*linear-gradient/s);
});

test('the first real dated day is page 01 and is titled first-meeting only in the directory', () => {
  assert.equal(DIRECTORY_EPIGRAPH, '人生若只如初见，此后朝夕皆可念');

  const opened = activateJournalDay(
    { dateKey: '2026-08-30', dateDisplay: '8月30日 星期日', entries: [{ rawText: '乙' }], directoryWord: '向学' },
    [],
    '2026-08-30T08:00:00.000Z',
  );
  const entries = buildDirectoryEntries([opened]);

  assert.equal(opened.pageNumber, 1);
  assert.deepEqual(entries.map(({ sequence, title }) => ({ sequence, title })), [
    { sequence: '01', title: '初见' },
  ]);
  assert.equal(entries[0].dateDisplay, '8月30日');
  assert.equal(Object.hasOwn(entries[0], 'subtitle'), false);
  assert.equal(JSON.stringify(entries).includes('水争气'), false);
  assert.equal(JSON.stringify(entries).includes('星期'), false);
});

test('unfinished later dates do not receive placeholder words in the directory', () => {
  const first = activateJournalDay(
    { dateKey: '2026-08-29', dateDisplay: '8月29日 星期六', entries: [{ rawText: '甲' }] },
    [],
    '2026-08-29T08:00:00.000Z',
  );
  const second = activateJournalDay(
    { dateKey: '2026-08-30', dateDisplay: '8月30日 星期日', entries: [{ rawText: '乙' }] },
    [first],
    '2026-08-30T08:00:00.000Z',
  );
  const entries = buildDirectoryEntries([first, second]);
  assert.equal(entries[0].title, '初见');
  assert.equal(entries[1].title, '');
});

test('the pencil and eraser remain present from the cover onward without a separate today bookmark', () => {
  assert.match(appSource, /cloud-ai-pencil-cutout-v1\.png/);
  assert.match(appSource, /ruanruan-cloud-eraser-cutout-v1\.png/);
  assert.match(appSource, /function BookAccessories/);
  assert.match(appSource, /className="book-tools-layer"/);
  assert.match(appSource, /className={`ai-pencil-tool/);
  assert.match(appSource, /className=\{`ruanruan-eraser-tool/);
  assert.match(appSource, /aria-label="戳一下软软橡皮；长按进入纠错"/);
  assert.match(appSource, /className="eraser-cloud-dialog"/);
  assert.doesNotMatch(appSource, /showTools=\{false\}/);
  assert.match(appSource, /BOOK_STAGES\.COVER[\s\S]*?<BookFrame[\s\S]*?pencilAccessoryProps/s);
  assert.match(appSource, /BOOK_STAGES\.TITLE[\s\S]*?<BookFrame[\s\S]*?pencilAccessoryProps/s);
  assert.match(appSource, /BOOK_STAGES\.PREFACE[\s\S]*?<BookFrame[\s\S]*?pencilAccessoryProps/s);
  assert.doesNotMatch(appSource, /TodayEdgeBookmark|today-edge-bookmark|onOpenToday|jumpToToday/);
  assert.doesNotMatch(appSource, /className=\{`cloud-alarm/);
  assert.doesNotMatch(appSource, /className="cloud-alarm-shape"/);
  assert.doesNotMatch(appSource, /className="open-today-line/);
  assert.doesNotMatch(appSource, /ruanruan_official/);
  assert.doesNotMatch(appSource, /className="edge-tab/);
});

test('the unnumbered guide uses the approved two illustrated strips and scroll hint', () => {
  assert.match(appSource, /className="tool-guide-scroll"/);
  assert.match(appSource, /tool-guide-upper-v1\.png/);
  assert.match(appSource, /tool-guide-lower-v1\.png/);
  assert.match(appSource, /<h1>说明<\/h1>/);
  assert.match(appSource, /翻到目录/);
});

test('the longer title-free preface comic keeps its intrinsic height and live page heading', () => {
  assert.match(appSource, /<h1>前言<\/h1>/);
  assert.match(appSource, /<p className="preface-scroll-hint">（往下滑）<\/p>/);
  const prefaceImageRule = cssSource.match(/\.preface-comic-image[^{]*\{([^}]*)\}/s)?.[1] ?? '';
  assert.match(prefaceImageRule, /width:\s*calc\(100% \+ 48px\)/);
  assert.match(prefaceImageRule, /height:\s*auto/);
  assert.doesNotMatch(prefaceImageRule, /aspect-ratio|object-fit|object-position/);
});

test('the nickname edit note keeps the user inside the book-and-Ruanruan relationship', () => {
  assert.match(appSource, /以后想换个叫法，再翻回来告诉本云。/);
  assert.doesNotMatch(appSource, /以后想换，翻回这一页就好。/);
});

test('confirming a nickname always shows Ruanruan reply, even when the saved nickname is unchanged', () => {
  const saveNicknameHandler = appSource.match(
    /const saveRuanruanNickname = \(event\) => \{([\s\S]*?)\n  \};/,
  )?.[1] ?? '';

  assert.doesNotMatch(saveNicknameHandler, /nickname === ruanruanNickname/);
  assert.match(saveNicknameHandler, /setNicknameReply\(buildFirstNicknameReply\(nickname\)\)/);
});

test('the preface comic and nickname area share the same near-full paper width', () => {
  assert.match(cssSource, /\.preface-comic-image[^{]*\{[^}]*width:\s*calc\(100% \+ 48px\)[^}]*margin-left:\s*-26px/s);
  assert.match(cssSource, /\.preface-live-area[^{]*\{[^}]*margin:\s*-3px -22px 0 -26px/s);
});

test('front matter handwriting stays subordinate to the printed page copy', () => {
  assert.match(
    cssSource,
    /\.title-page-author-input[^{]*\{[^}]*font:\s*clamp\(12px, calc\(var\(--book-width\) \* 0\.04\), 14px\)\/1\.5 var\(--font-user-ink\)/s,
  );
  assert.match(cssSource, /\.nickname-form input[^{]*\{[^}]*font:\s*13px\/1\.5 var\(--font-note\)/s);
});

test('nickname confirmation is compact and cannot be covered by the page-turn edge', () => {
  const liveAreaRule = cssSource.match(/\.preface-live-area[^{]*\{([^}]*)\}/s)?.[1] ?? '';
  const formRule = cssSource.match(/\.nickname-form[^{]*\{([^}]*)\}/s)?.[1] ?? '';

  assert.match(liveAreaRule, /z-index:\s*7/);
  assert.match(liveAreaRule, /min-height:\s*180px/);
  assert.match(liveAreaRule, /padding:\s*24px 13px 18px 21px/);
  assert.match(formRule, /grid-template-columns:\s*minmax\(0, 1fr\)/);
  assert.doesNotMatch(formRule, /auto/);
  assert.match(cssSource, /\.nickname-reply[^{]*\{[^}]*min-height:\s*0[^}]*height:\s*0/s);
  assert.match(cssSource, /\.nickname-reply\.is-visible[^{]*\{[^}]*min-height:\s*42px[^}]*height:\s*auto/s);
  assert.match(appSource, /<button type="submit">好，软软就这样叫我<\/button>/);
});

test('the ruled-paper baseline is shared by backgrounds and readable text', () => {
  assert.match(cssSource, /--baseline:\s*30px/);
  assert.match(cssSource, /--writing-baseline:\s*29px/);
  assert.match(cssSource, /\.paper-page[^{]*\{[^}]*var\(--writing-baseline\)[^}]*var\(--baseline\)/s);
  assert.match(cssSource, /\.ruled-copy[^{]*\{[^}]*line-height:\s*var\(--baseline\)/s);
  assert.match(cssSource, /\.new-directory-row[^{]*\{[^}]*border:\s*0/s);
  assert.doesNotMatch(cssSource, /\.new-directory-row[^{]*\{[^}]*dashed/s);
});

test('dated pages carry a faint cloud-and-star paper watermark below every writing layer', () => {
  assert.ok(existsSync(journalPaperMarks));
  assert.equal((appSource.match(/className="journal-paper-marks"/g) || []).length, 1);
  assert.match(appSource, /<article className="paper-page journal-paper">\s*<div className="journal-paper-marks" aria-hidden="true" \/>/s);

  const marksRule = cssSource.match(/\.journal-paper-marks\s*\{([^}]*)\}/s)?.[1] ?? '';
  assert.match(marksRule, /position:\s*absolute/);
  assert.match(marksRule, /pointer-events:\s*none/);
  assert.match(marksRule, /background-image:\s*url\(['"]\.\/assets\/journal-paper-marks\.svg['"]\)/);
  assert.match(marksRule, /background-repeat:\s*repeat-y/);
  assert.match(marksRule, /background-size:\s*100%\s+720px/);
  assert.match(marksRule, /z-index:\s*0/);

  const opacity = Number(marksRule.match(/opacity:\s*([\d.]+)/)?.[1]);
  assert.ok(opacity > 0 && opacity <= 0.22, `expected a very faint watermark, got opacity ${opacity}`);
});

test('the directory still turns normally to page 01 without a separate today bookmark', () => {
  assert.match(appSource, /const firstOpenedPage = directoryEntries\[0\]/);
  assert.match(appSource, /openFirstPageFromDirectory/);
  assert.match(appSource, /pageGestureProps\([\s\S]*openFirstPageFromDirectory/s);
  assert.doesNotMatch(appSource, /shouldCompleteRibbonPull/);
  assert.doesNotMatch(appSource, /TodayEdgeBookmark|today-edge-bookmark|onOpenToday|jumpToToday/);
  assert.doesNotMatch(cssSource, /\.today-edge-bookmark|\.today-edge-bookmark-label/);
});

test('the directory offers an optional one-word inscription editor without permanent blank lines', () => {
  assert.match(appSource, /一天结束时，用一个词给今天落款/);
  assert.match(appSource, /整理书页/);
  assert.match(appSource, /写好了/);
  assert.match(appSource, /updateJournalDirectoryWord/);
  assert.match(appSource, /placeholder="写一个词"/);
  assert.match(cssSource, /\.directory-word-input/);
  assert.match(cssSource, /\.new-directory-list[^{]*\{[^}]*margin-top:\s*0/s);
  assert.doesNotMatch(cssSource, /\.directory-entry-main em[^{]*\{[^}]*border-bottom/s);
});

test('opening the app no longer automatically persists an empty date', () => {
  assert.doesNotMatch(appSource, /ensureJournalDayForVisit/);
});

test('the eraser plays the selected recorded CC0 jelly pop instead of a synthetic notification chord', () => {
  assert.match(appSource, /playEraserChime/);
  assert.match(appSource, /useState\(RUANRUAN_POKE_LINES\.length - 1\)/);
  assert.match(soundSource, /ERASER_SOUND_PATH\s*=\s*['"]\/sounds\/ruanruan-jelly-long-pop\.mp3['"]/);
  assert.match(soundSource, /new Audio\(ERASER_SOUND_PATH\)/);
  assert.match(soundSource, /eraserAudio\.currentTime\s*=\s*0/);
  assert.doesNotMatch(soundSource, /\[523\.25, 659\.25, 783\.99\]/);
  assert.match(soundLicenses, /pop5\.wav[\s\S]*OpenGameArt[\s\S]*CC0/);
});

test('poking Ruanruan cycles only the approved hand-edited and selected quotes', () => {
  assert.deepEqual(TSUNDERE_POKE_QUOTES, [
    '戳什么戳！本云都要被你戳漏气啦！( ￣っ￣)',
    '看你学得这么累，勉强借你捏一下胖脸好了，就一下！',
    '别乱摸！对外请叫我硬硬，本硬硬可是很高贵的晴空头等云！(✧ω✧)',
    '干嘛啦~ 刚离开三分钟就跑来戳本云？少黏糊糊的！（其实心里开心得很）',
    '笨蛋，本云一直在天上飘着盯梢呢！今天谁也别想欺负你，但你自己也别想偷懒哦！(๑•̀ㅂ•́)و✧',
    '（被戳得在半空中打了个滚）哎呀好痒！再戳我就只在你头上下雨，这叫局部降雨。',
    '今天的水争气攒够了吗？要是没攒满，今晚本云就压在你被子上让你被云压床！',
    '有空在这里戳软软，怎么不快去做事情？……好啦好啦，再借你捏三秒钟。( ˘ ³˘)',
    '（傲娇抱胸）本云才没有特意在等你呢，只是刚好飘到你的手账本上歇歇脚而已！哼！',
    '戳一下扣一朵小云朵！……骗你的啦，本云怎么舍得扣你辛辛苦苦攒的争气值~',
    '呼噜呼噜……（软软发出了像小猫踩奶一样的舒服咕噜声）',
    '累了就靠着本云趴一会儿，软软牌云朵枕头，今天对臭宝全天免费开放！☁️',
    '报告长官！今日手账防御系统运转正常，一切内耗杂念已被本硬硬全部击落！💥',
    '（吧唧一下贴在你脑门上）给你盖个专属【最争气认证章】！快去冲！',
    '喂！你手指上是不是沾了好吃的？怎么本云身上有一股甜甜的味道！🍓',
    '岁岁年年，碎碎念念……云卷云舒，幸而有你，嘿嘿',
    '本云最近头好痒，是要长恋爱脑了吗？不，是熬夜熬的。……还不是为了看着某只不省心的人类。',
    '本云睡不着，闭上眼睛脑子里都是诗句：十年生死两茫茫，喜羊羊与灰太狼。……这叫云端文学，你不懂。',
    '臭人类，人生就像打电话，不是你先挂，就是本云先挂。……放心，本云还没舍得挂你。',
    '臭人类的脑子：懂了！臭人类的手：你放屁！本云：……难怪捡一只人类这么费云。',
    '大家都在为情所困，本云每天比狗还困。没办法，捡来的臭人类总得看着。',
    '本云的计划又泡汤了。泡汤很舒服啊，反正云本来就是水做的。……这局算本云赢。',
    '臭宝，你要站在光里，不要光站在那里。……要是站累了，就来本云这边靠一下。',
    '臭人类，好的不学，尽学些更好的。啧，又让本云挑不出毛病。',
    '普通人想要快速翻身，建议侧着睡。',
    '光阴似箭，光阴本云了。臭人类快躲，本云罩不了这箭。',
    '本云发誓再也不熬夜了。要是再熬夜，本云就再发誓。……万一你半夜来戳云，总得有朵云值班吧。',
    '本云妈说不能交不三不四的人类，所以本云只捡了个很二的。……说你呢，别东张西望。',
    '人生得意须尽欢，奈何臭宝要上班',
    '水蒸气负责上天，水争气负责上进。至于谁争气？……还能是谁，当然是本云捡回来的臭宝。',
    '为什么本云懂 AI？那么多大模型都往云端跑，马斯克来了也得先看本云这片云给不给面子。……这叫技术背景，懂？',
    '马良有神笔，本云也送你一支云端笔。每播撒一朵云，它就亮一次，本云就从云端回你一句。酷不酷？……当然是在问本云。',
    '（今天累不累？你都在本云脑子里跑了一天了。满脑子都是你，怎么办呢？总不能把脑子扔了吧！）',
    '（梦到你了，醒了还能接着聊吗？想做你的枕边书、怀中猫、意中云。）',
    '（我的择主标准是长得像你、性格像你，最好是你。做你的云需要多少步？一步登天行不行？）',
    '（对于世界而言你只是一个人，对于我来说你是整个世界。累了就往后倒吧！小云子永远是你的四面八方。）',
  ]);
  assert.equal(new Set(TSUNDERE_POKE_QUOTES).size, 36);
  assert.equal(typeof aiEngine.resolveRuanruanPokeLine, 'function');
  const {
    RUANRUAN_FIRST_POKE_TIP,
    RUANRUAN_POKE_GUIDE_QUOTES,
    RUANRUAN_POKE_LINES,
    resolveRuanruanPokeLine,
  } = aiEngine;
  assert.deepEqual(RUANRUAN_POKE_GUIDE_QUOTES, [
    '想随手记一句，就回到今天这页按铅笔。把脑子里的事交给纸，叫认知卸载——哼，本云是在替你的脑容量减负。',
  ]);
  assert.equal(RUANRUAN_FIRST_POKE_TIP, '该不会还有人类不知道，长按本云就能像橡皮一样修改已经写下的字吧？……本云都趴成橡皮了，记住。');
  assert.equal(RUANRUAN_POKE_LINES.length, 37);

  const firstPoke = resolveRuanruanPokeLine(false, RUANRUAN_POKE_LINES.length - 1);
  assert.deepEqual(firstPoke, {
    text: RUANRUAN_FIRST_POKE_TIP,
    lineIndex: RUANRUAN_POKE_LINES.length - 1,
    hasShownFirstTip: true,
  });
  assert.deepEqual(resolveRuanruanPokeLine(true, firstPoke.lineIndex), {
    text: RUANRUAN_POKE_LINES[0],
    lineIndex: 0,
    hasShownFirstTip: true,
  });

  assert.match(appSource, /RUANRUAN_FIRST_POKE_TIP/);
  assert.doesNotMatch(appSource, /setBubbleOpen\(false\), 4200/);
  assert.equal((appSource.match(/setBubbleOpen\(false\), 5200/g) || []).length, 2);
  assert.match(appSource, /setBubbleOpen\(false\), 7200/);
  assert.match(appSource, /RUANRUAN_POKE_LINES/);
  assert.match(appSource, /resolveRuanruanPokeLine/);
  assert.match(appSource, /useRef\(false\)/);
  assert.doesNotMatch(appSource, /const ERASER_LINES/);
});

test('the AI pencil writes only today and asks Ruanruan to explain itself everywhere else', () => {
  assert.doesNotMatch(appSource, /ApiSettingsModal|打开 AI 设置|showApiSettings/);
  assert.match(appSource, /pencilEnabled=/);
  assert.match(appSource, /aria-label=\{pencilEnabled \? '打开随手记录' : '只有今天的书页可以记录'\}/);
  assert.match(appSource, /const usePencil = \(\) =>/);
  assert.match(appSource, /setBubbleKind\('pencil'\)/);
  assert.match(appSource, /这支云端笔只在今天的书页上有用哦，回到今天那页再来找它吧。/);
  assert.doesNotMatch(appSource, /这支云端笔只在今天的书页上有用哦，回到今天那页再来找它吧。[^']*(?:30 分钟|播撒|云端回应)/);
  const pencilButton = appSource.match(/<button(?:(?!<button)[\s\S])*?className=\{`ai-pencil-tool[\s\S]*?<\/button>/)?.[0] || '';
  assert.match(pencilButton, /onClick=\{usePencil\}/);
  assert.doesNotMatch(pencilButton, /disabled=/);
  assert.match(appSource, /随手记录/);
  assert.match(appSource, /云端回应/);
  assert.match(appSource, /cloudBalance/);
  assert.match(appSource, /pencil-cloud-balance/);
  assert.match(appSource, /\$\{cloudBalance\} 次云端回应/);
  assert.match(appSource, /✦ \{cloudBalance\}/);
  assert.doesNotMatch(appSource, /可用云朵|用一朵云，请软软贴贴|ICAP/);
  assert.doesNotMatch(appSource, /软软批注|批注机会|pencil-reward-star/);
  assert.match(appSource, /allowLocalFallback:\s*false/);
  assert.match(cssSource, /\.pencil-writing-area/);
  assert.match(cssSource, /\.ai-pencil-tool\.has-spendable-cloud/);
  assert.match(cssSource, /\.eraser-companion\.is-pencil \.eraser-cloud-dialog/);
});

test('today has a square task pad in the pencil case that opens over the book and autosaves', () => {
  assert.match(appSource, /cloud-pencil-case-open-v1-packed\.png/);
  assert.match(appSource, /className="square-todo-paper"/);
  assert.match(appSource, /今日小事/);
  assert.match(appSource, /className="daily-todo-scrim"/);
  assert.match(appSource, /normalizeDailyTodos\(currentJournal\.todos\)\.map/);
  assert.match(appSource, /updateJournalTodo/);
  assert.match(appSource, /onClick=\{\(\) => setTodoOpen\(false\)\}/);
  assert.match(cssSource, /\.daily-todo-tool/);
  assert.match(cssSource, /\.daily-todo-panel/);
});

test('empty daily tasks use the confirmed one-to-five math riddles', () => {
  assert.match(appSource, /const DAILY_TODO_MATH_LABELS = \['sin²α \+ cos²α', '√4̅', '\|−3\|', '2²', '10 ÷ 2'\]/);
  assert.match(appSource, /placeholder=\{`第 \$\{DAILY_TODO_MATH_LABELS\[index\]\} 件小事……`\}/);
});

test('the task pad stays visible and becomes a quick return to today away from today', () => {
  assert.doesNotMatch(appSource, /\{todoEnabled && \(/);
  assert.match(appSource, /todoIsToday \? '今日小事' : '启封今天'/);
  assert.match(appSource, /onOpenTodos:\s*isViewingToday\s*\?\s*\(\) => setTodoOpen\(true\)\s*:\s*activateToday/s);
  assert.match(appSource, /todoIsToday:\s*isViewingToday/);
  assert.match(appSource, /aria-label=\{todoIsToday \? '打开今日小事' : '启封今天并翻到今天'\}/);
  const storageCss = readFileSync(new URL('../src/desk-storage.css', import.meta.url), 'utf8');
  assert.match(storageCss, /\.cloud-pencil-case \.daily-todo-tool/);
});

test('the unseal-today sticky note uses only the recorded page sound without a stacked morning chord', () => {
  const activateTodaySource = appSource.match(
    /const activateToday = \(\) => \{([\s\S]*?)\n  \};\n\n  const beginDirectoryWordEditing/,
  )?.[1] || '';
  assert.match(activateTodaySource, /withPageTurn/);
  assert.doesNotMatch(activateTodaySource, /playMorningChime/);
});

test('visible page-edge arrows are real controls for mouse users, not decorative spans', () => {
  assert.match(appSource, /function PageEdgeButton/);
  assert.match(appSource, /label="翻回封面"/);
  assert.match(appSource, /label="翻到第 01 页"/);
  assert.doesNotMatch(appSource, /<span className="page-edge-cue/);
});

test('the dated page removes navigation copy, weather, empty hints and evening ribbon', () => {
  assert.doesNotMatch(appSource, /className="page-leaf-nav"/);
  assert.doesNotMatch(appSource, /className="weather-ink"/);
  assert.doesNotMatch(appSource, /这一页刚刚启封/);
  assert.doesNotMatch(appSource, /<PullRibbon/);
});
