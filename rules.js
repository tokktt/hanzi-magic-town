// Pure deterministic rules for Hanzi Magic Town (汉字魔法小镇).
// No DOM, no Math.random, no Date: only S and the kernel's seeded tools.
(() => {
  const FALLBACK_BANK = [
    { id: 1, ch: '日', py: 'rì', word: '红日', emoji: '☀️', level: 1, theme: 'nature', clue: '大自然里的魔法：红日' },
    { id: 2, ch: '月', py: 'yuè', word: '月亮', emoji: '🌙', level: 1, theme: 'nature', clue: '大自然里的魔法：月亮' },
    { id: 3, ch: '水', py: 'shuǐ', word: '喝水', emoji: '💧', level: 1, theme: 'nature', clue: '大自然里的魔法：喝水' },
    { id: 4, ch: '火', py: 'huǒ', word: '大火', emoji: '🔥', level: 1, theme: 'nature', clue: '大自然里的魔法：大火' },
    { id: 5, ch: '山', py: 'shān', word: '高山', emoji: '⛰️', level: 1, theme: 'nature', clue: '大自然里的魔法：高山' },
    { id: 6, ch: '木', py: 'mù', word: '木头', emoji: '🪵', level: 1, theme: 'nature', clue: '大自然里的魔法：木头' },
    { id: 7, ch: '花', py: 'huā', word: '花朵', emoji: '🌺', level: 1, theme: 'nature', clue: '大自然里的魔法：花朵' },
    { id: 8, ch: '鸟', py: 'niǎo', word: '小鸟', emoji: '🐦', level: 1, theme: 'animals', clue: '动物乐园的小伙伴：小鸟' },
    { id: 9, ch: '鱼', py: 'yú', word: '小鱼', emoji: '🐟', level: 1, theme: 'animals', clue: '动物乐园的小伙伴：小鱼' },
    { id: 10, ch: '猫', py: 'māo', word: '小猫', emoji: '🐱', level: 1, theme: 'animals', clue: '动物乐园的小伙伴：小猫' },
    { id: 11, ch: '果', py: 'guǒ', word: '水果', emoji: '🍎', level: 1, theme: 'food', clue: '美味果园小厨房：水果' },
    { id: 12, ch: '家', py: 'jiā', word: '回家', emoji: '🏠', level: 1, theme: 'home', clue: '温暖小镇小家里：回家' },
  ];

  function getBank() {
    return (typeof window !== 'undefined' && Array.isArray(window.HANZI_BANK) && window.HANZI_BANK.length >= 12)
      ? window.HANZI_BANK
      : FALLBACK_BANK;
  }

  function slotPositions() {
    return [
      { id: 'slot-0', x: 430, y: 690 },
      { id: 'slot-1', x: 800, y: 690 },
      { id: 'slot-2', x: 1170, y: 690 },
    ];
  }

  function buildQuestion(deckIndex, deck, bank, t) {
    const targetItem = deck[deckIndex % deck.length];
    const sameLevel = bank.filter((x) => x.level === targetItem.level && x.ch !== targetItem.ch && x.py !== targetItem.py);
    const pool = sameLevel.length >= 2 ? sameLevel : bank.filter((x) => x.ch !== targetItem.ch);

    const distractors = [];
    const used = new Set([targetItem.ch]);
    let guard = 0;
    while (distractors.length < 2 && guard < 100) {
      guard += 1;
      const cand = t.pick(pool);
      if (cand && !used.has(cand.ch)) {
        used.add(cand.ch);
        distractors.push(cand);
      }
    }

    const correctSlot = t.int(0, 2);
    const positions = slotPositions();
    let dIdx = 0;
    const slots = positions.map((pos, idx) => {
      const item = idx === correctSlot ? targetItem : distractors[dIdx++];
      return {
        id: pos.id,
        x: pos.x,
        y: pos.y,
        ch: item.ch,
        py: item.py,
        word: item.word,
        emoji: item.emoji,
        eliminated: false,
      };
    });

    return { targetItem, correctSlot, slots };
  }

  function selectSeededDeck(bank, level, theme, count, t) {
    let pool = bank.filter(
      (item) => (!level || item.level === level) && (theme === 'all' || item.theme === theme)
    );
    if (pool.length < 3) pool = bank.filter((item) => !level || item.level === level);
    if (pool.length < 3) pool = bank;

    const copy = pool.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = t.int(0, i);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, Math.min(count, copy.length)).map((item) => ({ ...item, isReview: false }));
  }

  window.GAME_RULES = {
    init(seed, t) {
      const bank = getBank();
      const cfg = (typeof window !== 'undefined' && window.__HANZI_CONFIG__) || {};
      const level = cfg.level || 1;
      const theme = cfg.theme || 'all';
      const mode = cfg.mode || 'adventure';
      const target = cfg.target || 6;
      const maxMistakes = cfg.maxMistakes || 4;
      const maxTurns = target * 3;

      const deck = Array.isArray(cfg.deck) && cfg.deck.length >= target
        ? cfg.deck.slice(0, target)
        : selectSeededDeck(bank, level, theme, target, t);

      const q = buildQuestion(0, deck, bank, t);

      return {
        level,
        theme,
        mode,
        round: 1,
        target,
        score: 0,
        good: 0,
        streak: 0,
        mistakes: 0,
        maxMistakes,
        turnsLeft: maxTurns,
        hintActive: false,
        deck,
        deckIndex: 0,
        targetItem: q.targetItem,
        correctSlot: q.correctSlot,
        slots: q.slots,
        stickers: [],
        keeper: { id: 'keeper', x: 210, y: 420, line: 'keeper.start' },
        events: [],
      };
    },

    actions(S) {
      const acts = S.slots
        .filter((slot) => !slot.eliminated)
        .map((slot) => ({ id: `pick-${slot.id}`, at: slot.id }));
      acts.push({ id: 'hint', idle: true });
      return acts;
    },

    apply(S, a, t) {
      S.events = [];
      S.turnsLeft = Math.max(0, S.turnsLeft - 1);

      if (a.id === 'hint') {
        S.hintActive = true;
        const wrongSlots = S.slots.filter((s, idx) => idx !== S.correctSlot && !s.eliminated);
        if (wrongSlots.length > 0) {
          const drop = t.pick(wrongSlots);
          drop.eliminated = true;
        }
        S.keeper.line = 'keeper.hint';
        S.events.push({ kind: 'hint', ch: S.targetItem.ch, word: S.targetItem.word });
        return;
      }

      const idx = S.slots.findIndex((s) => s.id === a.at);
      if (idx < 0) return;
      const picked = S.slots[idx];

      if (idx === S.correctSlot) {
        S.score += 1;
        S.good = S.score;
        S.streak += 1;
        S.hintActive = false;
        S.stickers.push({ ch: picked.ch, emoji: picked.emoji, word: picked.word });
        S.keeper.line = S.streak >= 3 ? 'keeper.streak' : 'keeper.correct';
        S.events.push({
          kind: 'magic',
          at: picked.id,
          ch: picked.ch,
          py: picked.py,
          word: picked.word,
          emoji: picked.emoji,
          isReview: Boolean(S.targetItem.isReview),
        });

        S.deckIndex += 1;
        if (S.score < S.target) {
          S.round += 1;
          const bank = getBank();
          const q = buildQuestion(S.deckIndex, S.deck, bank, t);
          S.targetItem = q.targetItem;
          S.correctSlot = q.correctSlot;
          S.slots = q.slots;
        }
      } else {
        S.mistakes += 1;
        S.streak = 0;
        picked.eliminated = true;
        S.keeper.line = 'keeper.tryAgain';
        S.events.push({
          kind: 'gentle-miss',
          at: picked.id,
          pickedCh: picked.ch,
          pickedWord: picked.word,
          targetCh: S.targetItem.ch,
          targetWord: S.targetItem.word,
        });
      }
    },

    status(S) {
      if (S.score >= S.target) return 'won';
      if (S.mistakes >= S.maxMistakes || S.turnsLeft <= 0) return 'lost';
      return 'playing';
    },

    progress(S) {
      return S.target > 0 ? S.score / S.target : 0;
    },

    tags() {
      return [];
    },

    env: {
      observe(S) {
        return {
          round: S.round,
          target: S.target,
          score: S.score,
          mistakes: S.mistakes,
          maxMistakes: S.maxMistakes,
          turnsLeft: S.turnsLeft,
          level: S.level,
          targetTheme: S.targetItem.theme,
          targetWord: S.targetItem.word,
          targetPinyin: S.targetItem.py,
          eliminated: S.slots.map((s) => (s.eliminated ? 1 : 0)),
          slotPinyins: S.slots.map((s) => s.py),
        };
      },
      task({ difficulty }) {
        const d = Math.max(1, Math.min(3, difficulty || 1));
        return {
          level: d,
          target: [6, 8, 10][d - 1],
          maxMistakes: [4, 4, 3][d - 1],
        };
      },
      setup(S, { spec }, t) {
        S.level = spec.level;
        S.target = spec.target;
        S.maxMistakes = spec.maxMistakes;
        S.turnsLeft = spec.target * 3;
        const bank = getBank();
        S.deck = selectSeededDeck(bank, S.level, 'all', S.target, t);
        S.deckIndex = 0;
        const q = buildQuestion(0, S.deck, bank, t);
        S.targetItem = q.targetItem;
        S.correctSlot = q.correctSlot;
        S.slots = q.slots;
      },
      verify(S) {
        const outcome = window.GAME_RULES.status(S);
        return { success: outcome === 'won', outcome, score: S.score };
      },
      counterfactual(S) {
        return [
          { ...S, seed: (S.seed ^ 1) >>> 0 },
          { ...S, _rng: (S._rng ^ 1) >>> 0 },
        ];
      },
    },
  };
})();
