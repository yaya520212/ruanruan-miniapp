import { getNextPageTurnSoundIndex } from './journalBookModel.js';

// Web Audio synthesis is kept for small UI cues. Page turns use recorded paper
// samples so the book does not sound like filtered electronic noise.

let audioCtx = null;
let lastPageTurnSoundIndex = -1;
export const PAGE_TURN_SOUND_PATHS = [
  '/sounds/book-flip-user.mp3',
];
export const ERASER_SOUND_PATH = '/sounds/ruanruan-jelly-long-pop.mp3';
const pageTurnAudioPool = typeof Audio === 'undefined'
  ? []
  : PAGE_TURN_SOUND_PATHS.map((path) => {
      const audio = new Audio(path);
      audio.preload = 'auto';
      audio.volume = 0.42;
      return audio;
    });
const eraserAudio = typeof Audio === 'undefined' ? null : new Audio(ERASER_SOUND_PATH);
if (eraserAudio) {
  eraserAudio.preload = 'auto';
  eraserAudio.volume = 0.34;
}

function getAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

// 1. 软萌泡泡波 (Pop sound for cloud popping / clicking)
export function playPopSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    const now = ctx.currentTime;

    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.12);
  } catch {
    // Ignore audio autoplay restrictions
  }
}

// The selected half-second jelly pop follows the visible squash and rebound
// without sounding like a system notification. The visual response remains
// usable if a browser blocks audio playback.
export function playEraserChime() {
  try {
    if (!eraserAudio) return;
    eraserAudio.pause();
    eraserAudio.currentTime = 0;
    const playPromise = eraserAudio.play();
    if (playPromise?.catch) playPromise.catch(() => {});
  } catch {
    // Ignore audio restrictions; the visual response still works.
  }
}

// 2. 🌅 朝霞唤醒和弦 (Morning sunrise ascending pentatonic chime)
export function playMorningChime() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      const startTime = ctx.currentTime + index * 0.1;
      const duration = 0.6;

      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0.2, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration);
    });
  } catch {}
}

// 3. 🌇 晚霞落款魔法音 (Sunset mystical chime)
export function playEveningChime() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const notes = [1046.5, 880, 783.99, 659.25, 523.25]; // Descending
    notes.forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      const startTime = ctx.currentTime + index * 0.12;
      const duration = 0.8;

      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0.25, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration);
    });
  } catch {}
}

// 4. 傲娇 Q 弹音效 (Boing for cloud poke)
export function playTsundereBoing() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    const now = ctx.currentTime;

    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.15);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.25);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.28);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.28);
  } catch {}
}

// 5. 🎙️ 录音开始提示音
export function playListenBeep() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    const now = ctx.currentTime;

    osc.frequency.setValueAtTime(587.33, now); // D5
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.08);
  } catch {}
}

// 6. 📖 真实手账翻书/翻纸沙沙声 (Realistic Paper Flip Sound)
export function playPaperFlipSound() {
  try {
    if (pageTurnAudioPool.length) {
      const nextIndex = getNextPageTurnSoundIndex(lastPageTurnSoundIndex, pageTurnAudioPool.length);
      lastPageTurnSoundIndex = nextIndex;
      const audio = pageTurnAudioPool[nextIndex];
      audio.pause();
      audio.currentTime = 0;
      const playPromise = audio.play();
      if (playPromise?.catch) playPromise.catch(() => playSyntheticPaperFlip());
      return;
    }

    playSyntheticPaperFlip();
  } catch {
    playSyntheticPaperFlip();
  }
}

function playSyntheticPaperFlip() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const bufferSize = ctx.sampleRate * 0.18; // 180ms
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // 生成白噪声并用包络模拟纸张摩擦沙沙声
    for (let i = 0; i < bufferSize; i++) {
      const progress = i / bufferSize;
      // 快速上升，柔和衰减的抛物线包络
      const envelope = Math.sin(progress * Math.PI) * (1 - progress * 0.5);
      data[i] = (Math.random() * 2 - 1) * envelope;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    // 带通滤波让声音像柔和的纸张质感，而不是刺耳的电子噪音
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, ctx.currentTime);
    filter.Q.setValueAtTime(1.2, ctx.currentTime);

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(now);
  } catch {}
}
