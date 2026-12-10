// Ebbinghaus Forgetting Curve Spaced-Repetition Engine for Hanzi Magic Town.
// Tracks all 1,000 characters across 8 retention stages with localStorage persistence.
(() => {
  const STORAGE_KEY = 'hanzi-town:ebbinghaus:v1';
  const TIME_OFFSET_KEY = 'hanzi-town:ebbinghaus:offset:v1';

  // Standard Ebbinghaus review intervals (ms):
  // 5 min, 30 min, 12 hr, 1 day, 2 days, 4 days, 7 days, 15 days
  const INTERVALS_MS = [
    5 * 60 * 1000,
    30 * 60 * 1000,
    12 * 3600 * 1000,
    1 * 86400 * 1000,
    2 * 86400 * 1000,
    4 * 86400 * 1000,
    7 * 86400 * 1000,
    15 * 86400 * 1000,
  ];

  const STAGE_LABELS_ZH = ['5分钟', '30分钟', '12小时', '1天', '2天', '4天', '7天', '15天(牢记)'];
  const STAGE_LABELS_EN = ['5m', '30m', '12h', '1d', '2d', '4d', '7d', '15d (Mastered)'];

  function loadRecords() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveRecords(records) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch { /* ignore storage quota errors */ }
  }

  function getTimeOffset() {
    try {
      return Number(localStorage.getItem(TIME_OFFSET_KEY)) || 0;
    } catch {
      return 0;
    }
  }

  function setTimeOffset(ms) {
    try {
      localStorage.setItem(TIME_OFFSET_KEY, String(ms));
    } catch { /* ignore */ }
  }

  function virtualNow() {
    return Date.now() + getTimeOffset();
  }

  // Estimate live retention R = exp(-elapsed / stability) in [0, 1]
  function retentionOf(rec, now = virtualNow()) {
    if (!rec || !rec.lastReview) return 0;
    const elapsed = Math.max(0, now - rec.lastReview);
    const interval = INTERVALS_MS[Math.min(rec.stage || 0, INTERVALS_MS.length - 1)];
    // At elapsed == interval, retention drops to ~e^-0.5 ≈ 60% (optimal Ebbinghaus review threshold)
    return Math.max(0.05, Math.min(1, Math.exp(-0.5 * (elapsed / interval))));
  }

  function recordResult(ch, isCorrect, now = virtualNow()) {
    const records = loadRecords();
    const prev = records[ch] || {
      stage: 0,
      seen: 0,
      correct: 0,
      streak: 0,
      lastReview: 0,
      nextReview: 0,
    };
    const seen = prev.seen + 1;
    let stage = prev.stage;
    let streak = prev.streak;
    let correct = prev.correct;
    let nextReview;

    if (isCorrect) {
      correct += 1;
      streak += 1;
      stage = prev.seen === 0 ? 0 : Math.min(INTERVALS_MS.length - 1, prev.stage + 1);
      nextReview = now + INTERVALS_MS[stage];
    } else {
      streak = 0;
      stage = Math.max(0, prev.stage - 2);
      // Re-appear soon (1 minute) so the child reinforces it gently
      nextReview = now + 60 * 1000;
    }

    records[ch] = {
      stage,
      seen,
      correct,
      streak,
      lastReview: now,
      nextReview,
    };
    saveRecords(records);
    return records[ch];
  }

  function getDueEntries(bank, { level = 0, theme = 'all', now = virtualNow() } = {}) {
    const records = loadRecords();
    return bank
      .filter((item) => (!level || item.level === level) && (theme === 'all' || item.theme === theme))
      .filter((item) => {
        const r = records[item.ch];
        return r && r.seen > 0 && r.nextReview <= now;
      })
      .sort((a, b) => {
        const ra = records[a.ch];
        const rb = records[b.ch];
        return (ra.nextReview - rb.nextReview) || (ra.stage - rb.stage);
      });
  }

  function selectRoundDeck(bank, { level = 1, theme = 'all', mode = 'adventure', count = 6, seed = 1, now = virtualNow() } = {}) {
    const records = loadRecords();
    const pool = bank.filter(
      (item) => (!level || item.level === level) && (theme === 'all' || item.theme === theme)
    );
    const effectivePool = pool.length >= 4 ? pool : bank.filter((item) => !level || item.level === level);

    // Deterministic seeded shuffle helper
    let rng = (seed * 2654435761) >>> 0;
    const nextRand = () => {
      rng = (rng + 0x6d2b79f5) >>> 0;
      let t = rng;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const shuffle = (arr) => {
      const copy = arr.slice();
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(nextRand() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    };

    const due = effectivePool
      .filter((item) => records[item.ch] && records[item.ch].nextReview <= now)
      .sort((a, b) => records[a.ch].nextReview - records[b.ch].nextReview);

    const learned = effectivePool
      .filter((item) => records[item.ch] && records[item.ch].seen > 0)
      .sort((a, b) => retentionOf(records[a.ch], now) - retentionOf(records[b.ch], now));

    const unseen = shuffle(effectivePool.filter((item) => !records[item.ch] || records[item.ch].seen === 0));

    const chosen = [];
    const used = new Set();
    const pushItem = (item, isReview) => {
      if (!item || used.has(item.ch) || chosen.length >= count) return;
      used.add(item.ch);
      chosen.push({ ...item, isReview });
    };

    if (mode === 'review') {
      for (const item of due) pushItem(item, true);
      for (const item of learned) pushItem(item, true);
      for (const item of unseen) pushItem(item, false);
    } else {
      // Adventure mode: mix up to 40% Ebbinghaus due reviews + fresh characters
      const reviewQuota = Math.min(due.length, Math.max(1, Math.floor(count * 0.4)));
      for (let i = 0; i < reviewQuota; i++) pushItem(due[i], true);
      for (const item of unseen) pushItem(item, false);
      for (const item of learned) pushItem(item, true);
    }

    return chosen;
  }

  function getStats(bank, now = virtualNow()) {
    const records = loadRecords();
    const byLevel = {
      1: { total: 0, learned: 0, mastered: 0, due: 0 },
      2: { total: 0, learned: 0, mastered: 0, due: 0 },
      3: { total: 0, learned: 0, mastered: 0, due: 0 },
    };
    const stageCounts = Array(INTERVALS_MS.length).fill(0);
    let totalLearned = 0;
    let totalMastered = 0;
    let totalDue = 0;
    let retentionSum = 0;

    for (const item of bank) {
      const bucket = byLevel[item.level];
      if (bucket) bucket.total += 1;
      const rec = records[item.ch];
      if (rec && rec.seen > 0) {
        totalLearned += 1;
        if (bucket) bucket.learned += 1;
        const s = Math.min(rec.stage || 0, INTERVALS_MS.length - 1);
        stageCounts[s] += 1;
        retentionSum += retentionOf(rec, now);
        if (s >= 5) {
          totalMastered += 1;
          if (bucket) bucket.mastered += 1;
        }
        if (rec.nextReview <= now) {
          totalDue += 1;
          if (bucket) bucket.due += 1;
        }
      }
    }

    return {
      totalChars: bank.length,
      totalLearned,
      totalMastered,
      totalDue,
      avgRetention: totalLearned ? Math.round((retentionSum / totalLearned) * 100) : 0,
      stageCounts,
      byLevel,
    };
  }

  function advanceSimulatedDays(days) {
    setTimeOffset(getTimeOffset() + days * 86400 * 1000);
    return virtualNow();
  }

  function resetAllProgress() {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(TIME_OFFSET_KEY);
    } catch { /* ignore */ }
  }

  window.EbbinghausEngine = {
    INTERVALS_MS,
    STAGE_LABELS_ZH,
    STAGE_LABELS_EN,
    loadRecords,
    recordResult,
    retentionOf,
    getDueEntries,
    selectRoundDeck,
    getStats,
    virtualNow,
    advanceSimulatedDays,
    resetAllProgress,
  };
})();
