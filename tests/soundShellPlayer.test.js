import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const playerModelUrl = new URL('../src/utils/soundShellPlayer.js', import.meta.url);
const appSource = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const cssSource = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8');
const collectedSoundsSource = readFileSync(new URL('../src/data/collectedSounds.js', import.meta.url), 'utf8');
const shellArtwork = new URL('../src/assets/generated/cloud-sea-sound-shell-v1.png', import.meta.url);
const collectedSoundsUrl = new URL('../src/data/collectedSounds.js', import.meta.url);
const removedBirdSound = new URL('../public/sounds/collected/birds.mp3', import.meta.url);

test('choosing a collected sound starts it and every sound loops by default', async () => {
  assert.ok(existsSync(playerModelUrl), 'sound-shell player model is missing');
  const { chooseCollectedSound } = await import(playerModelUrl);
  const next = chooseCollectedSound({ selectedId: null, isPlaying: false }, 'rain-window');

  assert.deepEqual(next, { selectedId: 'rain-window', isPlaying: true });
});

test('the only playback action toggles the chosen sound between play and pause', async () => {
  assert.ok(existsSync(playerModelUrl), 'sound-shell player model is missing');
  const { toggleCollectedSound } = await import(playerModelUrl);

  assert.deepEqual(
    toggleCollectedSound({ selectedId: 'rain-window', isPlaying: true }),
    { selectedId: 'rain-window', isPlaying: false },
  );
  assert.deepEqual(
    toggleCollectedSound({ selectedId: 'rain-window', isPlaying: false }),
    { selectedId: 'rain-window', isPlaying: true },
  );
  assert.deepEqual(
    toggleCollectedSound({ selectedId: null, isPlaying: false }),
    { selectedId: null, isPlaying: false },
  );
});

test('the Web desk keeps a shell entry and a sound picker without loop or volume settings', () => {
  assert.ok(existsSync(shellArtwork), 'transparent sound-shell artwork is missing');
  assert.match(appSource, /cloud-sea-sound-shell-v1\.png/);
  assert.match(appSource, /className={`sound-shell-tool/);
  assert.match(appSource, /海螺里藏着的声音/);
  assert.match(appSource, /audio\.loop\s*=\s*true/);
  assert.match(appSource, /fadeSoundAudio/);
  assert.match(cssSource, /\.sound-shell-tool/);
  assert.match(cssSource, /\.sound-collection-panel/);
  assert.doesNotMatch(appSource, /单曲循环|循环播放|音量设置|type="range"/);
  assert.doesNotMatch(appSource, /sound-tide-mark/);
  assert.doesNotMatch(cssSource, /\.sound-tide-mark/);
  assert.match(cssSource, /\.collected-sound-list article\s*\{[^}]*grid-template-columns:\s*1fr 38px/s);
  assert.doesNotMatch(appSource, /sound\.description/);
  assert.doesNotMatch(collectedSoundsSource, /\d+\s*分|\d+\s*秒/);
});

test('the sound shell stays above the pencil and outside Ruanruan dialogue space', () => {
  assert.match(
    cssSource,
    /\.sound-shell-tool\s*\{[^}]*left:\s*112px[^}]*bottom:\s*calc\(100% \+ var\(--pencil-stage-lift\) \+ 48px\)/s,
  );
});

test('the shell collection gives every sound a scene-based display name', async () => {
  const { COLLECTED_SOUNDS } = await import(collectedSoundsUrl);
  assert.deepEqual(
    COLLECTED_SOUNDS.map(({ id, title, src }) => ({ id, title, src })),
    [
      { id: 'music', title: '清晨清醒', src: '/sounds/collected/music.mp3' },
      {
        id: 'stars-for-you',
        title: '朝霞启封',
        src: '/sounds/collected/stars-for-you.m4a',
      },
      {
        id: 'nsdr-midday-rest',
        title: '正午休息',
        src: '/sounds/collected/nsdr-midday-rest-louder.m4a',
      },
      {
        id: 'floating-tabs',
        title: '傍晚温暖',
        src: '/sounds/collected/floating-tabs.m4a',
      },
      {
        id: 'before-lights',
        title: '晚霞落款',
        src: '/sounds/collected/before-the-lights.mp3',
      },
      {
        id: 'crystal-bowl',
        title: '黄昏不昏',
        src: '/sounds/collected/crystal-bowl-balanced.mp3',
      },
      { id: 'hand-rub', title: '夜半陪伴', src: '/sounds/collected/hand-rub-good.mp3' },
    ],
  );
  assert.equal(COLLECTED_SOUNDS.filter(({ id }) => id === 'birds').length, 0);
  assert.equal(existsSync(removedBirdSound), false);
  for (const sound of COLLECTED_SOUNDS) {
    assert.ok(
      existsSync(new URL(`../public${sound.src}`, import.meta.url)),
      `${sound.title} audio file is missing`,
    );
  }
});

test('confirmed sound meanings appear after the four-character title in parentheses', async () => {
  const { COLLECTED_SOUNDS } = await import(collectedSoundsUrl);
  assert.deepEqual(
    COLLECTED_SOUNDS.map(({ title, note }) => ({ title, note })),
    [
      { title: '清晨清醒', note: '鸟鸣与轻音乐，适合晨间学习' },
      { title: '朝霞启封', note: '适合开启今天的第一段专注' },
      {
        title: '正午休息',
        note: '午休睡不着怎么办？跟随心理学发明的 NSDR 休息法，简短高效，跟随着音频里的人声就行，休息完收获两倍精力',
      },
      { title: '傍晚温暖', note: '轻柔旋律，适合傍晚继续用功' },
      { title: '晚霞落款', note: '适合在总结今天、复盘今天的小确幸时用' },
      { title: '黄昏不昏', note: '水晶钵能量音，适合放松后重新集中' },
      { title: '夜半陪伴', note: 'ASMR 搓手声，适合深夜平复心情' },
    ],
  );
  assert.match(
    appSource,
    /sound\.note\s*&&\s*<span>（\{sound\.note\}）<\/span>/,
  );
});
