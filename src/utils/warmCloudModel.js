export const WARM_CLOUD_ROUND_MINUTES = 30;
export const WARM_CLOUD_ROUND_MS = WARM_CLOUD_ROUND_MINUTES * 60 * 1000;

function safeNow(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : Date.now();
}

function releasedCount(journal) {
  return Math.max(0, Math.floor(Number(journal?.releasedCloudsCount) || 0));
}

function spendableCloudCount(journal) {
  const storedCount = Object.hasOwn(journal || {}, 'cloudBalance')
    ? journal.cloudBalance
    : journal?.feedbackCredits;
  return Math.max(0, Math.floor(Number(storedCount) || 0));
}

function roundElapsed(round, nowMs) {
  const saved = Math.max(0, Number(round?.accumulatedMs) || 0);
  if (round?.status !== 'running' || !Number.isFinite(Number(round.startedAtMs))) {
    return Math.min(WARM_CLOUD_ROUND_MS, saved);
  }
  return Math.min(WARM_CLOUD_ROUND_MS, saved + Math.max(0, nowMs - Number(round.startedAtMs)));
}

export function getWarmCloudRoundSnapshot(journal, now = Date.now()) {
  const round = journal?.warmCloudRound;
  const releasedClouds = releasedCount(journal);
  if (!round) {
    return {
      status: 'idle',
      elapsedMs: 0,
      remainingMs: WARM_CLOUD_ROUND_MS,
      percent: 0,
      pendingClouds: 0,
      releasedClouds,
    };
  }

  const elapsedMs = roundElapsed(round, safeNow(now));
  const ready = elapsedMs >= WARM_CLOUD_ROUND_MS || round.status === 'ready';
  return {
    status: ready ? 'ready' : round.status === 'paused' ? 'paused' : 'running',
    elapsedMs: ready ? WARM_CLOUD_ROUND_MS : elapsedMs,
    remainingMs: ready ? 0 : WARM_CLOUD_ROUND_MS - elapsedMs,
    percent: ready ? 100 : Math.round((elapsedMs / WARM_CLOUD_ROUND_MS) * 100),
    pendingClouds: ready ? 1 : 0,
    releasedClouds,
  };
}

function minuteSecondParts(durationMs, rounding = 'floor') {
  const safeDuration = Math.max(0, Number(durationMs) || 0);
  const totalSeconds = rounding === 'ceil'
    ? Math.ceil(safeDuration / 1000)
    : Math.floor(safeDuration / 1000);
  return {
    minutes: Math.floor(totalSeconds / 60),
    seconds: totalSeconds % 60,
  };
}

export function formatWarmCloudExactProgress(snapshot) {
  if (!snapshot || snapshot.status === 'idle') return '这一朵云还没有开始长。';
  if (snapshot.status === 'ready') return '已经积满 30 分钟，杯口的云长好啦。';
  const elapsed = minuteSecondParts(snapshot.elapsedMs);
  const remaining = minuteSecondParts(snapshot.remainingMs, 'ceil');
  const lead = snapshot.status === 'paused' ? '暂停在' : '已经积了';
  return `${lead} ${elapsed.minutes} 分 ${elapsed.seconds} 秒，还差 ${remaining.minutes} 分 ${remaining.seconds} 秒凝成一朵云。`;
}

export function startWarmCloudRound(journal, now = Date.now()) {
  if (!journal || journal.warmCloudRound) return journal;
  const startedAtMs = safeNow(now);
  return {
    ...journal,
    warmCloudRound: {
      status: 'running',
      createdAtMs: startedAtMs,
      startedAtMs,
      accumulatedMs: 0,
    },
  };
}

export function pauseWarmCloudRound(journal, now = Date.now()) {
  if (!journal?.warmCloudRound || journal.warmCloudRound.status !== 'running') return journal;
  const snapshot = getWarmCloudRoundSnapshot(journal, now);
  return {
    ...journal,
    warmCloudRound: {
      ...journal.warmCloudRound,
      status: snapshot.status === 'ready' ? 'ready' : 'paused',
      startedAtMs: null,
      accumulatedMs: snapshot.elapsedMs,
    },
  };
}

export function resumeWarmCloudRound(journal, now = Date.now()) {
  if (!journal?.warmCloudRound || journal.warmCloudRound.status !== 'paused') return journal;
  return {
    ...journal,
    warmCloudRound: {
      ...journal.warmCloudRound,
      status: 'running',
      startedAtMs: safeNow(now),
    },
  };
}

export function abandonWarmCloudRound(journal) {
  if (!journal?.warmCloudRound || journal.warmCloudRound.status !== 'paused') return journal;
  return { ...journal, warmCloudRound: null };
}

function clockTime(timestamp) {
  const date = new Date(timestamp);
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function releaseWarmCloud(journal, rawText, now = Date.now()) {
  const text = String(rawText || '').trim();
  const releasedAtMs = safeNow(now);
  const snapshot = getWarmCloudRoundSnapshot(journal, releasedAtMs);

  if (!journal?.warmCloudRound || snapshot.status !== 'ready') {
    return { ok: false, error: '这朵云还没有凝满。', journal };
  }
  if (!text) {
    return { ok: false, error: '先认真写下一句复盘，再播撒这朵云。', journal };
  }

  const cloudNumber = releasedCount(journal) + 1;
  const createdAtMs = Number(journal.warmCloudRound.createdAtMs) || releasedAtMs - WARM_CLOUD_ROUND_MS;
  const recordedAt = new Date(releasedAtMs).toISOString();
  const entry = {
    id: `cloud-${releasedAtMs}`,
    kind: 'cloudReflection',
    createdAt: recordedAt,
    recordedAt,
    roundStartedAt: new Date(createdAtMs).toISOString(),
    startedAt: recordedAt,
    endedAt: null,
    startTime: clockTime(releasedAtMs),
    endTime: '',
    durationMinutes: WARM_CLOUD_ROUND_MINUTES,
    rawText: text,
    cloudNumber,
  };
  const entries = [...(journal.entries || []), entry];
  const currentJournal = { ...journal };
  delete currentJournal.feedbackCredits;

  return {
    ok: true,
    entry,
    journal: {
      ...currentJournal,
      entries,
      warmCloudRound: null,
      releasedCloudsCount: cloudNumber,
      cloudBalance: spendableCloudCount(journal) + 1,
      totalCloudsCount: cloudNumber,
      totalSteamMinutes: entries.reduce((sum, item) => sum + (Number(item.durationMinutes) || 0), 0),
    },
  };
}
