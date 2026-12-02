export const SOUND_FADE_MS = 320;

export function chooseCollectedSound(state, selectedId) {
  if (!selectedId) return state;
  return { selectedId, isPlaying: true };
}

export function toggleCollectedSound(state) {
  if (!state?.selectedId) return state;
  return { ...state, isPlaying: !state.isPlaying };
}

export function fadeSoundAudio(audio, targetVolume, duration = SOUND_FADE_MS, onComplete) {
  const target = Math.min(1, Math.max(0, Number(targetVolume) || 0));
  const startVolume = Math.min(1, Math.max(0, Number(audio?.volume) || 0));
  const startedAt = globalThis.performance?.now?.() ?? Date.now();
  const requestFrame = globalThis.requestAnimationFrame
    ? globalThis.requestAnimationFrame.bind(globalThis)
    : (callback) => globalThis.setTimeout(() => callback(Date.now()), 16);
  const cancelFrame = globalThis.cancelAnimationFrame
    ? globalThis.cancelAnimationFrame.bind(globalThis)
    : globalThis.clearTimeout.bind(globalThis);
  let frameId = null;
  let cancelled = false;

  const finish = () => {
    if (cancelled) return;
    audio.volume = target;
    onComplete?.();
  };

  if (!audio || duration <= 0 || startVolume === target) {
    if (audio) finish();
    return () => {};
  }

  const tick = (now) => {
    if (cancelled) return;
    const elapsed = Math.max(0, now - startedAt);
    const progress = Math.min(1, elapsed / duration);
    audio.volume = startVolume + ((target - startVolume) * progress);
    if (progress >= 1) {
      finish();
      return;
    }
    frameId = requestFrame(tick);
  };

  frameId = requestFrame(tick);
  return () => {
    cancelled = true;
    if (frameId !== null) cancelFrame(frameId);
  };
}
