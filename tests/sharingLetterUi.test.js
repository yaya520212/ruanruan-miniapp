import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const appSource = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const panelUrl = new URL('../src/components/SharingLetterPanel.jsx', import.meta.url);
const panelSource = readFileSync(panelUrl, 'utf8');
const cssSource = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');

test('the seventh desk object is one envelope named 分享信 and opens its own module', () => {
  assert.match(appSource, /className="sharing-letter-tool"/);
  assert.match(appSource, /aria-label="打开分享信"/);
  assert.match(appSource, /<SharingLetterPanel/);
  assert.match(cssSource, /\.sharing-letter-tool/);
});

test('the desk envelope is one quiet generated image with no caption or unread state', () => {
  assert.doesNotMatch(appSource, /<span>分享信<\/span>/);
  assert.match(appSource, /sharing-letter-envelope-v1\.png/);
  assert.match(appSource, /<img className="sharing-envelope"[^>]*alt=""[^>]*aria-hidden="true"/);
  assert.doesNotMatch(appSource, /sharingHasUpdates|有新的好友分享/);
  assert.match(cssSource, /\.sharing-letter-tool[^{]*\{[^}]*left:\s*60px[^}]*right:\s*auto[^}]*bottom:\s*calc\(100% \+ var\(--pencil-stage-lift\) \+ 76px\)[^}]*width:\s*64px[^}]*height:\s*50px/s);
  assert.match(cssSource, /\.sound-shell-tool[^{]*\{[^}]*left:\s*112px[^}]*width:\s*82px/s);
  assert.doesNotMatch(cssSource, /\.sharing-letter-tool > span:last-of-type/);
  assert.doesNotMatch(cssSource, /\.sharing-letter-tool > small/);
});

test('the module uses three bottom tabs and letter-like inbox rows rather than private chat', () => {
  assert.match(panelSource, /const SHARING_TABS/);
  assert.match(panelSource, /'来信'/);
  assert.match(panelSource, /'好友'/);
  assert.match(panelSource, /'我的'/);
  assert.match(panelSource, /className="sharing-inbox-row"/);
  assert.match(cssSource, /\.sharing-inbox-row/);
  assert.doesNotMatch(panelSource, /私信|聊天输入|发送消息/);
});

test('opening a friend keeps the physical book and flipping affordance but exposes no numbering clues', () => {
  assert.match(panelSource, /className="friend-book-shell"/);
  assert.match(panelSource, /className=\{`friend-book-page/);
  assert.match(panelSource, /翻看上一张分享页/);
  assert.match(panelSource, /翻看下一张分享页/);
  assert.doesNotMatch(panelSource, /top-page-number|pageNumber|pageCount|第\s*\{/);
});

test('visibility lives in 我的 and defaults are expressed as private or friend-visible', () => {
  assert.match(panelSource, /我的页面/);
  assert.match(panelSource, /仅自己可见/);
  assert.match(panelSource, /好友可见/);
  assert.match(panelSource, /onSetVisibility/);
});

test('friend interaction reuses the existing fixed kaomoji pool and has no free-form comment UI', () => {
  assert.match(panelSource, /QUICK_NOTE_KAOMOJI/);
  assert.match(panelSource, /toggleKaomoji/);
  assert.doesNotMatch(panelSource, /textarea|自由评论|发表评论/);
});

test('page owners can see the likes and kaomoji that came back to their own pages', () => {
  assert.match(panelSource, /className="sharing-own-reaction-summary"/);
  assert.match(panelSource, /喜欢了这一页/);
});

test('demo roles stay URL-only and never appear as a product control', () => {
  assert.match(appSource, /sharingDemo/);
  assert.match(panelSource, /demoMode/);
  assert.match(appSource, /get\('role'\)/);
  assert.doesNotMatch(panelSource, /双人试用|sharing-demo-switch|onSwitchUser/);
});

test('friend invitation explains the accept-first relationship and has a shareable link flow', () => {
  assert.match(panelSource, /对方打开并接受后，你们才会成为好友/);
  assert.match(panelSource, /className="friend-invite-sheet"/);
  assert.match(panelSource, /转发邀请给微信好友/);
  assert.match(panelSource, /接受邀请/);
  assert.match(appSource, /friendInvite/);
});

test('page sharing previews the real page with a blurred ending and two explicit delivery paths', () => {
  assert.match(panelSource, /className="shared-page-teaser"/);
  assert.match(panelSource, /className="shared-page-blur"/);
  assert.match(panelSource, /云边手账本/);
  assert.match(panelSource, /转发给微信好友/);
  assert.match(panelSource, /保存带水印预览图/);
  assert.match(panelSource, /downloadSharePreview/);
  assert.match(panelSource, /navigator\.share/);
  assert.doesNotMatch(panelSource, /确认内容，生成分享信|share-card-sky/);
  assert.match(cssSource, /\.shared-page-teaser/);
  assert.match(cssSource, /\.shared-page-blur/);
});

test('opening a shared link shows the complete page inside the app instead of the sender controls', () => {
  assert.match(panelSource, /getExternalSharedPage/);
  assert.match(panelSource, /className="incoming-shared-page"/);
  assert.match(appSource, /shareLetter/);
});

test('the MVP does not grow into moderation-heavy social features', () => {
  assert.doesNotMatch(panelSource, /拉黑|举报|自由评论|陌生人广场|排行榜/);
});
